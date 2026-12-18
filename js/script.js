(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const texto = valor => String(valor ?? "");
  const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sabores = typeof SABORES !== "undefined" && Array.isArray(SABORES) ? SABORES : [];
  const bebidas = typeof BEBIDAS !== "undefined" && Array.isArray(BEBIDAS) ? BEBIDAS : [];
  const loja = typeof LOJA !== "undefined" && LOJA ? LOJA : {};

  let categoria = "Todas";
  let modalidade = "Entrega";
  let mostrarTodos = false;
  let sacola = carregarSacola();
  let toastTimer = null;

  /* ========================================================================
     Utilitários: Toast e Formatação
     ======================================================================== */
  function avisar(msg) {
    const el = $("aviso");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 4000);
  }

  function formatarMoeda(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num <= 0) return "";
    return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatarMoedaCurta(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num <= 0) return "";
    return Number.isInteger(num)
      ? `R$ ${num}`
      : num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function obterTamanhos(sabor) {
    const t = sabor && sabor.tamanhos && typeof sabor.tamanhos === "object" ? sabor.tamanhos : {};
    return Object.entries(t).filter(([, v]) => Number.isFinite(Number(v)) && Number(v) > 0);
  }

  function abrirWhatsApp(mensagem) {
    const zap = texto(loja.whatsapp).replace(/\D/g, "");
    if (zap.length >= 12) {
      window.open(`https://wa.me/${zap}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer");
      return true;
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(mensagem).then(
        () => avisar("Mensagem copiada! Configure o WhatsApp em js/dados.js."),
        () => avisar("WhatsApp ainda não configurado em js/dados.js.")
      );
    } else {
      avisar("WhatsApp ainda não configurado em js/dados.js.");
    }
    return false;
  }

  function pedirDireto(saborNome, tamanho = "") {
    const detalhe = tamanho ? ` (${tamanho})` : "";
    const msg = saborNome
      ? `Olá! Gostaria de pedir uma pizza de ${saborNome}${detalhe} na Pizzaria do Detinho.`
      : "Olá! Gostaria de fazer um pedido na Pizzaria do Detinho.";
    abrirWhatsApp(msg);
  }

  /* ========================================================================
     Sacola Rápida de Pedido
     ======================================================================== */
  function carregarSacola() {
    try {
      const raw = localStorage.getItem("detinho_sacola_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function salvarSacola() {
    try {
      localStorage.setItem("detinho_sacola_v1", JSON.stringify(sacola));
    } catch {
      // ignora armazenamento indisponível
    }
  }

  function adicionarNaSacola(sabor, tamanho = "", preco = 0) {
    if (!sabor) return;
    const chave = `${sabor.nome}__${tamanho || "padrao"}`;
    const existente = sacola.find(item => item.chave === chave);
    if (existente) {
      existente.qtd += 1;
    } else {
      sacola.push({
        chave,
        nome: sabor.nome,
        img: sabor.img,
        tipo: sabor.tipo || "",
        foto: sabor.foto || "",
        tamanho: tamanho || "",
        preco: Number(preco) || 0,
        qtd: 1
      });
    }
    salvarSacola();
    atualizarSacolaUI();
    avisar(`${sabor.nome}${tamanho ? ` (${tamanho})` : ""} adicionada à sacola!`);
  }

  function alterarQtd(chave, delta) {
    const idx = sacola.findIndex(item => item.chave === chave);
    if (idx === -1) return;
    sacola[idx].qtd += delta;
    if (sacola[idx].qtd <= 0) sacola.splice(idx, 1);
    salvarSacola();
    atualizarSacolaUI();
  }

  function atualizarSacolaUI() {
    const totalItens = sacola.reduce((acc, item) => acc + item.qtd, 0);
    const badge = $("sacolaBadge");
    const btnHeader = $("abrirSacola");
    const btnFlut = $("sacolaFlutuante");
    const flutTexto = $("sacolaFlutTexto");

    if (badge) badge.textContent = String(totalItens);
    if (btnHeader) btnHeader.classList.toggle("has-items", totalItens > 0);
    if (btnFlut && flutTexto) {
      btnFlut.hidden = totalItens === 0;
      flutTexto.textContent = totalItens === 1 ? "Sacola · 1 item" : `Sacola · ${totalItens} itens`;
    }

    const lista = $("sacolaLista");
    const opcoes = $("sacolaOpcoes");
    const rodape = $("sacolaRodape");
    const totalEl = $("sacolaTotal");
    if (!lista || !opcoes || !rodape || !totalEl) return;

    lista.replaceChildren();

    if (!sacola.length) {
      const vazio = document.createElement("div");
      vazio.className = "bag-empty";
      const titulo = document.createElement("strong");
      titulo.textContent = "Sua sacola está vazia";
      const desc = document.createElement("p");
      desc.textContent = "Adicione seus sabores favoritos no cardápio ou gire a roleta para escolher.";
      vazio.append(titulo, desc);
      lista.append(vazio);
      opcoes.hidden = true;
      rodape.hidden = true;
      return;
    }

    opcoes.hidden = false;
    rodape.hidden = false;

    let somaComPreco = 0;
    let itensSemPreco = 0;

    sacola.forEach(item => {
      const linha = document.createElement("div");
      linha.className = "bag-item";

      const img = item.tipo === "bebida" && !item.foto ? el("span", "bag-thumb", "🥤") : document.createElement("img");
      if (item.tipo === "bebida" && item.foto) {
        img.src = `img/bebidas/${item.foto}`;
        img.alt = item.nome;
        img.onerror = () => img.replaceWith(el("span", "bag-thumb", "🥤"));
      } else if (img.tagName === "IMG") {
        img.src = `img/${item.img}.webp`;
        img.alt = `Pizza ${item.nome}`;
        img.onerror = () => { img.src = "img/destaque.png"; };
      }

      const info = document.createElement("div");
      info.className = "bag-item-info";
      const nomeEl = document.createElement("strong");
      nomeEl.textContent = item.nome;
      const subEl = document.createElement("small");
      if (item.preco > 0) {
        somaComPreco += item.preco * item.qtd;
        subEl.textContent = `${item.tamanho ? `${item.tamanho} · ` : ""}${formatarMoeda(item.preco * item.qtd)}`;
      } else {
        itensSemPreco += item.qtd;
        subEl.textContent = item.tamanho ? `${item.tamanho} · Valor a confirmar` : "Valor a confirmar";
      }
      info.append(nomeEl, subEl);

      const controles = document.createElement("div");
      controles.className = "bag-qty";
      const menos = document.createElement("button");
      menos.type = "button";
      menos.textContent = "−";
      menos.setAttribute("aria-label", `Diminuir quantidade de ${item.nome}`);
      menos.addEventListener("click", () => alterarQtd(item.chave, -1));

      const qtdEl = document.createElement("span");
      qtdEl.textContent = String(item.qtd);

      const mais = document.createElement("button");
      mais.type = "button";
      mais.textContent = "+";
      mais.setAttribute("aria-label", `Aumentar quantidade de ${item.nome}`);
      mais.addEventListener("click", () => alterarQtd(item.chave, 1));

      controles.append(menos, qtdEl, mais);
      linha.append(img, info, controles);
      lista.append(linha);
    });

    if (somaComPreco > 0 && itensSemPreco === 0) {
      totalEl.textContent = formatarMoeda(somaComPreco);
    } else if (somaComPreco > 0) {
      totalEl.textContent = `${formatarMoeda(somaComPreco)} + itens a confirmar`;
    } else {
      totalEl.textContent = "Valores a confirmar no WhatsApp";
    }
  }

  function abrirDrawerSacola() {
    const drawer = $("sacolaDrawer");
    const backdrop = $("sacolaBackdrop");
    const btnHeader = $("abrirSacola");
    if (!drawer || !backdrop) return;
    backdrop.hidden = false;
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    if (btnHeader) btnHeader.setAttribute("aria-expanded", "true");
    $("fecharSacola")?.focus();
  }

  function fecharDrawerSacola() {
    const drawer = $("sacolaDrawer");
    const backdrop = $("sacolaBackdrop");
    const btnHeader = $("abrirSacola");
    if (!drawer || !backdrop) return;
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;
    if (btnHeader) btnHeader.setAttribute("aria-expanded", "false");
  }

  function enviarSacolaWhatsApp() {
    if (!sacola.length) return;
    const linhas = ["Olá! Gostaria de fazer um pedido na Pizzaria do Detinho:", ""];
    sacola.forEach(item => {
      const tam = item.tamanho ? ` (${item.tamanho})` : "";
      const val = item.preco > 0 ? ` — ${formatarMoeda(item.preco * item.qtd)}` : "";
      linhas.push(`• ${item.qtd}x ${item.nome}${tam}${val}`);
    });
    linhas.push("", `Modalidade: ${modalidade}`);
    const obs = ($("sacolaObs")?.value || "").trim();
    if (obs) linhas.push(`Observações: ${obs}`);
    abrirWhatsApp(linhas.join("\n"));
  }

  /* ========================================================================
     Cardápio: Filtros, Busca e Cards
     ======================================================================== */
  function montarFiltros() {
    const area = $("cats");
    if (!area) return;
    const cats = ["Todas", ...new Set(sabores.map(s => s.cat))];
    const posicao = area.scrollLeft;
    area.replaceChildren();

    cats.forEach(cat => {
      const qtd = cat === "Todas"
        ? sabores.length
        : sabores.filter(s => s.cat === cat).length;

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "filter-btn" + (cat === categoria ? " active" : "");
      botao.setAttribute("aria-pressed", String(cat === categoria));

      const label = document.createElement("span");
      label.textContent = cat;
      const count = document.createElement("small");
      count.textContent = `(${qtd})`;

      botao.append(label, count);
      botao.addEventListener("click", () => {
        categoria = cat;
        montarFiltros();
        renderizarCardapio();
      });
      area.append(botao);
    });
    area.scrollLeft = posicao;
  }

  function renderizarCardapio() {
    const input = $("busca");
    const limparBtn = $("limparBusca");
    const grade = $("grade");
    const counter = $("menuCount");
    if (!grade || !input) return;

    const termo = input.value.trim().toLocaleLowerCase("pt-BR");
    if (limparBtn) limparBtn.hidden = termo.length === 0;

    grade.replaceChildren();

    const resultados = sabores.filter(s =>
      (categoria === "Todas" || s.cat === categoria) &&
      `${s.num ?? ""} ${s.nome} ${s.itens} ${s.cat}`.toLocaleLowerCase("pt-BR").includes(termo)
    );

    const paginar = categoria === "Todas" && termo === "" && !mostrarTodos && resultados.length > 12;
    const exibidos = paginar ? resultados.slice(0, 12) : resultados;

    if (counter) {
      counter.textContent = paginar
        ? `Mostrando 12 de ${resultados.length} sabores`
        : resultados.length === 1
          ? "1 sabor encontrado"
          : `${resultados.length} sabores disponíveis`;
    }

    const verTodosBtn = $("verTodosSabores");
    if (verTodosBtn) {
      const span = verTodosBtn.querySelector("span") || verTodosBtn;
      if (categoria === "Todas" && termo === "" && resultados.length > 12) {
        verTodosBtn.hidden = false;
        span.textContent = mostrarTodos
          ? "Mostrar menos sabores"
          : `Ver todos os ${resultados.length} sabores`;
      } else if (categoria !== "Todas" || termo !== "") {
        verTodosBtn.hidden = false;
        span.textContent = `Voltar para todos os ${sabores.length} sabores`;
      } else {
        verTodosBtn.hidden = true;
      }
    }

    if (!exibidos.length) {
      const vazio = document.createElement("div");
      vazio.className = "empty-menu";
      vazio.textContent = "Nenhuma pizza encontrada com esse filtro. Tente limpar a busca ou escolher outra categoria.";
      grade.append(vazio);
      return;
    }

    exibidos.forEach(s => {
      const card = document.createElement("article");
      card.className = "menu-card";

      const topo = document.createElement("div");
      topo.className = "menu-card-top";

      const foto = document.createElement("div");
      foto.className = "menu-card-image";

      const img = document.createElement("img");
      img.src = `img/${s.img}.webp`;
      img.alt = `Pizza ${s.nome}`;
      img.loading = "lazy";
      img.onerror = () => { img.src = "img/destaque.png"; };
      foto.append(img);

      const head = document.createElement("div");
      head.className = "menu-card-head";

      const badges = document.createElement("div");
      badges.className = "menu-card-badges";

      if (s.num) {
        const numTag = document.createElement("span");
        numTag.className = "menu-card-num";
        numTag.textContent = `${s.num}º`;
        badges.append(numTag);
      }

      const catTag = document.createElement("span");
      catTag.className = "menu-card-cat";
      catTag.textContent = s.cat;
      badges.append(catTag);

      const titulo = document.createElement("h3");
      titulo.textContent = s.nome;

      head.append(badges, titulo);
      topo.append(foto, head);

      const corpo = document.createElement("div");
      corpo.className = "menu-card-body";

      const descricao = document.createElement("p");
      descricao.textContent = s.itens;

      corpo.append(descricao);

      const tamanhos = obterTamanhos(s);
      const padraoIdx = tamanhos.length > 1 ? 1 : 0; // M por padrão quando houver P/M/G
      let tamanhoSelecionado = tamanhos.length ? tamanhos[padraoIdx][0] : "";
      let precoSelecionado = tamanhos.length ? Number(tamanhos[padraoIdx][1]) : 0;

      if (tamanhos.length) {
        const sizesWrap = document.createElement("div");
        sizesWrap.className = "menu-card-sizes";

        tamanhos.forEach(([nomeTam, valorTam], idx) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "size-chip" + (idx === padraoIdx ? " active" : "");

          const spanNome = document.createElement("span");
          spanNome.textContent = nomeTam;
          const strongVal = document.createElement("strong");
          strongVal.textContent = formatarMoedaCurta(valorTam);

          chip.append(spanNome, strongVal);
          chip.addEventListener("click", () => {
            sizesWrap.querySelectorAll(".size-chip").forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            tamanhoSelecionado = nomeTam;
            precoSelecionado = Number(valorTam);
          });
          sizesWrap.append(chip);
        });
        corpo.append(sizesWrap);
      } else {
        const nota = document.createElement("div");
        nota.className = "menu-card-price-note";
        nota.textContent = "Consulte tamanhos e valores pelo WhatsApp";
        corpo.append(nota);
      }

      const acoes = document.createElement("div");
      acoes.className = "menu-card-actions";

      const btnSacola = document.createElement("button");
      btnSacola.type = "button";
      btnSacola.className = "btn-add-bag";
      btnSacola.textContent = "+ Adicionar à sacola";
      btnSacola.addEventListener("click", () => {
        adicionarNaSacola(s, tamanhoSelecionado, precoSelecionado);
      });

      const btnDirect = document.createElement("button");
      btnDirect.type = "button";
      btnDirect.className = "btn-direct-wa";
      btnDirect.textContent = "Pedir direto";
      btnDirect.addEventListener("click", () => {
        pedirDireto(s.nome, tamanhoSelecionado);
      });

      acoes.append(btnSacola, btnDirect);
      corpo.append(acoes);
      card.append(topo, corpo);
      grade.append(card);
    });
  }

  /* ========================================================================
     Chuva de Ingredientes (Hero e Roleta)
     ======================================================================== */
  function chuva(x, y, n) {
    if (calmo) return;
    const itens = ["tomate", "brocolis", "azeitona"];
    for (let i = 0; i < n; i++) {
      const p = new Image();
      const angulo = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 170;
      p.src = `img/${itens[i % 3]}.png`;
      p.className = "pedaco";
      p.alt = "";
      p.style.left = `${x - 19}px`;
      p.style.top = `${y - 19}px`;
      document.body.append(p);

      const dx = Math.cos(angulo) * dist;
      const dy = Math.sin(angulo) * dist;
      p.animate(
        [
          { transform: "scale(0.6)" },
          { transform: `translate(${dx}px, ${dy - 55}px) rotate(${dx}deg)`, offset: 0.55, opacity: 1 },
          { transform: `translate(${dx * 1.28}px, ${dy + 135}px) rotate(${dx * 2}deg)`, opacity: 0 }
        ],
        {
          duration: 850 + Math.random() * 280,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards"
        }
      ).onfinish = () => p.remove();
    }
  }

  /* ========================================================================
     Roleta de Sabores
     ======================================================================== */
  function iniciarRoleta() {
    const roda = $("roda");
    const girarBtn = $("girar");
    const girarMiolo = $("girarMiolo");
    const sortearBtn = $("sortearRoda");
    const resCard = $("roletaResultado");
    const resImg = $("roletaImg");
    const resNome = $("roletaNome");
    const resItens = $("roletaItens");
    const addSacolaBtn = $("roletaAddSacola");
    const quererBtn = $("querer");

    if (!roda || !sabores.length) return;

    const MAX_FATIAS = 8;
    const tons = ["#3a120e", "#1d1512", "#2b1c14"];
    let roletaSabores = [];
    let total = 0;
    let passo = 0;

    function escolherSaboresIniciais() {
      if (sabores.length <= MAX_FATIAS) return sabores.slice();
      const destaques = ["Calabresa", "Mussarela", "Portuguesa", "Frango", "4 Queijos", "Carne Seca", "Camarão", "Chocolate"];
      const lista = destaques.map(n => sabores.find(s => s.nome === n)).filter(Boolean);
      return lista.length >= 6 ? lista : sabores.slice(0, MAX_FATIAS);
    }

    function embaralharSabores() {
      const copia = sabores.slice();
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia.slice(0, Math.min(MAX_FATIAS, copia.length));
    }

    function montarRoda(lista) {
      roletaSabores = lista;
      total = roletaSabores.length;
      passo = 360 / total;

      const stops = [];
      roletaSabores.forEach((_, i) => {
        const inicio = (i * passo).toFixed(2);
        const fim = ((i + 1) * passo).toFixed(2);
        const cor = tons[i % tons.length];
        stops.push(`${cor} ${inicio}deg ${(Number(fim) - 0.8).toFixed(2)}deg`);
        stops.push(`rgba(229, 184, 92, 0.42) ${(Number(fim) - 0.8).toFixed(2)}deg ${fim}deg`);
      });
      roda.style.background = `conic-gradient(from -${(passo / 2).toFixed(2)}deg, ${stops.join(", ")})`;

      roda.replaceChildren();
      roletaSabores.forEach((s, i) => {
        const fatia = document.createElement("div");
        fatia.className = "roda-fatia";
        fatia.style.setProperty("--ang", `${i * passo}deg`);

        const conteudo = document.createElement("div");
        conteudo.className = "roda-fatia-conteudo";

        const img = document.createElement("img");
        img.src = `img/${s.img}.webp`;
        img.alt = "";
        img.draggable = false;
        img.onerror = () => { img.src = "img/destaque.png"; };

        const nome = document.createElement("span");
        nome.textContent = s.nome;

        conteudo.append(img, nome);
        fatia.append(conteudo);
        roda.append(fatia);
      });
    }

    montarRoda(escolherSaboresIniciais());

    let ang = 0;
    let vel = 0;
    let quadro = null;
    let antes = 0;
    let pega = null;
    let sorteado = null;

    const pintar = () => {
      roda.style.transform = `rotate(${ang}deg)`;
    };

    function revelar() {
      const idx = ((Math.round(-ang / passo) % total) + total) % total;
      sorteado = roletaSabores[idx];
      if (!sorteado) return;

      if (resImg) {
        resImg.src = `img/${sorteado.img}.webp`;
        resImg.alt = `Pizza ${sorteado.nome}`;
      }
      if (resNome) resNome.textContent = `Deu ${sorteado.num ? `${sorteado.num}º ` : ""}${sorteado.nome}!`;
      if (resItens) resItens.textContent = sorteado.itens;
      if (quererBtn) quererBtn.dataset.pedir = sorteado.nome;
      if (resCard) {
        resCard.hidden = false;
        if (window.innerWidth <= 600) {
          resCard.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "nearest" });
        }
      }

      const r = roda.getBoundingClientRect();
      chuva(r.left + r.width / 2, r.top + 24, 16);
    }

    function rodar(t) {
      const dt = Math.min(t - antes, 32);
      antes = t;
      if (Math.abs(vel) > 0.03) {
        ang += vel * dt;
        vel *= Math.pow(0.9978, dt);
      } else {
        const alvo = Math.round(ang / passo) * passo;
        ang += (alvo - ang) * Math.min(dt / 120, 1);
        if (Math.abs(alvo - ang) < 0.25) {
          ang = alvo;
          pintar();
          revelar();
          return;
        }
      }
      pintar();
      quadro = requestAnimationFrame(rodar);
    }

    function soltar(v) {
      cancelAnimationFrame(quadro);
      vel = v;
      if (resCard) resCard.hidden = true;
      if (calmo) {
        ang = Math.floor(Math.random() * total) * passo;
        pintar();
        revelar();
        return;
      }
      antes = performance.now();
      quadro = requestAnimationFrame(rodar);
    }

    const girarAgora = () => soltar(1.45 + Math.random() * 1.15);
    girarBtn?.addEventListener("click", girarAgora);
    girarMiolo?.addEventListener("click", girarAgora);

    sortearBtn?.addEventListener("click", () => {
      cancelAnimationFrame(quadro);
      ang = 0;
      pintar();
      if (resCard) resCard.hidden = true;
      montarRoda(embaralharSabores());
      avisar("Novos sabores colocados na roleta!");
    });

    addSacolaBtn?.addEventListener("click", () => {
      if (!sorteado) return;
      const tams = obterTamanhos(sorteado);
      const padrao = tams.length > 1 ? 1 : 0;
      const tam = tams.length ? tams[padrao][0] : "";
      const prc = tams.length ? Number(tams[padrao][1]) : 0;
      adicionarNaSacola(sorteado, tam, prc);
    });

    const anguloPonteiro = e => {
      const r = roda.parentElement.getBoundingClientRect();
      return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI;
    };

    roda.addEventListener("pointerdown", e => {
      cancelAnimationFrame(quadro);
      roda.setPointerCapture(e.pointerId);
      pega = { a: anguloPonteiro(e), t: e.timeStamp, v: 0 };
    });

    roda.addEventListener("pointermove", e => {
      if (!pega) return;
      const a = anguloPonteiro(e);
      const d = ((a - pega.a + 540) % 360) - 180;
      const dt = e.timeStamp - pega.t || 16;
      ang += d;
      pintar();
      pega = { a, t: e.timeStamp, v: d / dt };
    });

    const finalizarArraste = e => {
      if (!pega) return;
      const v = e.timeStamp - pega.t > 80 ? 0 : pega.v;
      pega = null;
      soltar(Math.max(-3, Math.min(3, v || 0.9)));
    };

    roda.addEventListener("pointerup", finalizarArraste);
    roda.addEventListener("pointercancel", finalizarArraste);
  }

  /* ========================================================================
     Redes Sociais & Horário
     ======================================================================== */
  function configurarLoja() {
    const instagram = texto(loja.instagram).trim();
    const whatsapp = texto(loja.whatsapp).replace(/\D/g, "");
    const horario = texto(loja.horario).trim();
    const telefones = Array.isArray(loja.telefones) ? loja.telefones : [];
    const endereco = texto(loja.endereco).trim();
    const bebidas = texto(loja.bebidas).trim();

    const instagramLink = $("instagramLink");
    const whatsappLink = $("whatsappLink");
    const horarioTexto = $("horarioTexto");
    const telefonesTexto = $("telefonesTexto");
    const enderecoTexto = $("enderecoTexto");
    const bebidasNota = $("bebidasNota");
    const topHours = $("topHours");
    const socialNote = $("socialNote");

    let ativos = 0;

    if (instagramLink) {
      if (instagram) {
        instagramLink.href = instagram;
        instagramLink.classList.remove("is-disabled");
        instagramLink.setAttribute("aria-disabled", "false");
        ativos++;
      } else {
        instagramLink.removeAttribute("href");
        instagramLink.classList.add("is-disabled");
        instagramLink.setAttribute("aria-disabled", "true");
      }
    }

    if (whatsappLink) {
      if (whatsapp.length >= 12) {
        whatsappLink.href = `https://wa.me/${whatsapp}`;
        whatsappLink.classList.remove("is-disabled");
        whatsappLink.setAttribute("aria-disabled", "false");
        ativos++;
      } else {
        whatsappLink.removeAttribute("href");
        whatsappLink.classList.add("is-disabled");
        whatsappLink.setAttribute("aria-disabled", "true");
      }
    }

    if (horario) {
      if (horarioTexto) horarioTexto.textContent = horario;
      if (topHours) {
        topHours.textContent = horario;
        topHours.hidden = false;
      }
    }
    if (telefones.length && telefonesTexto) {
      telefonesTexto.textContent = telefones.join(" · ");
    }
    if (endereco && enderecoTexto) {
      enderecoTexto.textContent = `${endereco}. ${horario || "Será um prazer receber você e sua família em nossa mesa."}`;
    }
    if (bebidas && bebidasNota) {
      bebidasNota.textContent = `🍹 ${bebidas}`;
    }

    if (socialNote) {
      socialNote.textContent = ativos
        ? "Canais oficiais da Pizzaria do Detinho em Monte Santo, Bahia."
        : "Os links do Instagram e WhatsApp podem ser configurados em js/dados.js.";
    }
  }

  /* ========================================================================
     Hero Interativo, Navegação, Lightbox e Brasas
     ======================================================================== */
  function iniciarHero() {
    const disco = document.querySelector(".disco");
    if (disco) {
      disco.addEventListener("click", e => {
        const rect = disco.getBoundingClientRect();
        const cx = e.clientX || rect.left + rect.width / 2;
        const cy = e.clientY || rect.top + rect.height / 2;
        chuva(cx, cy, 14);
        if (!calmo) {
          disco.animate(
            [
              { rotate: "0deg", scale: 1 },
              { scale: 1.06, offset: 0.4 },
              { rotate: "360deg", scale: 1 }
            ],
            { duration: 900, easing: "cubic-bezier(0.77, 0, 0.175, 1)" }
          );
        }
      });
    }

    const palco = $("palco3d");
    const inicio = $("inicio");
    if (!calmo && palco && inicio && window.matchMedia("(pointer: fine)").matches) {
      const camadas = palco.querySelectorAll("[data-z]");
      inicio.addEventListener("pointermove", e => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        camadas.forEach(c => {
          const z = Number(c.dataset.z) || 0;
          c.style.transform = `translate(${x * z}px, ${y * z}px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
        });
      });
    }
  }

  function iniciarNavegacao() {
    const menu = $("menu");
    const nav = $("nav");
    const backdrop = $("navBackdrop");
    const topo = $("topo");

    function fecharMenu() {
      if (!nav || !menu || !backdrop) return;
      nav.classList.remove("open");
      backdrop.hidden = true;
      menu.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-label", "Abrir menu");
    }

    if (menu && nav && backdrop) {
      menu.addEventListener("click", () => {
        const aberto = nav.classList.toggle("open");
        backdrop.hidden = !aberto;
        menu.setAttribute("aria-expanded", String(aberto));
        menu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
      });

      backdrop.addEventListener("click", fecharMenu);
      nav.querySelectorAll("a").forEach(link => link.addEventListener("click", fecharMenu));
    }

    // Scrollspy e header scrolled
    const atualizarTopo = () => {
      topo?.classList.toggle("scrolled", window.scrollY > 36);
      const barra = $("progresso");
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (barra && max > 0) {
        barra.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
      }
      const subir = $("subir");
      if (subir) {
        subir.classList.toggle("on", window.scrollY > 560);
        if (!calmo && subir.firstElementChild) {
          subir.firstElementChild.style.transform = `rotate(${window.scrollY * 0.18}deg)`;
        }
      }
    };

    atualizarTopo();
    window.addEventListener("scroll", atualizarTopo, { passive: true });

    $("subir")?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: calmo ? "auto" : "smooth" });
    });

    // Destaque ativo na navegação
    const navLinks = Array.from(document.querySelectorAll("#nav a[href^='#']"));
    const secoes = navLinks
      .map(a => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    if ("IntersectionObserver" in window && secoes.length) {
      const spy = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === id));
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      secoes.forEach(sec => spy.observe(sec));
    }
  }

  function iniciarLightbox() {
    const box = $("lightbox");
    const img = $("lightboxImg");
    const cap = $("lightboxCaption");
    const fechar = $("lightboxFechar");
    if (!box || !img || !cap) return;

    function abrir(src, legenda) {
      img.src = src;
      img.alt = legenda || "";
      cap.textContent = legenda || "";
      box.hidden = false;
      fechar?.focus();
    }

    function fecharBox() {
      box.hidden = true;
      img.src = "";
    }

    document.querySelectorAll("[data-lightbox]").forEach(el => {
      el.addEventListener("click", () => abrir(el.dataset.lightbox, el.dataset.caption));
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          abrir(el.dataset.lightbox, el.dataset.caption);
        }
      });
    });

    fechar?.addEventListener("click", fecharBox);
    box.addEventListener("click", e => {
      if (e.target === box) fecharBox();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (!box.hidden) fecharBox();
        if ($("sacolaDrawer")?.classList.contains("open")) fecharDrawerSacola();
        if ($("nav")?.classList.contains("open")) {
          $("nav").classList.remove("open");
          $("navBackdrop").hidden = true;
          $("menu")?.setAttribute("aria-expanded", "false");
        }
      }
    });
  }

  function iniciarRevelacao() {
    const alvos = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !calmo) {
      const obs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.02, rootMargin: "0px 0px -24px 0px" });
      alvos.forEach(el => obs.observe(el));
    } else {
      alvos.forEach(el => el.classList.add("visible"));
    }
  }

  function iniciarBrasas() {
    if (calmo) return;
    const tela = $("brasas");
    if (!tela) return;
    const ctx = tela.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let pontos = [];

    const medir = () => {
      w = tela.width = window.innerWidth;
      h = tela.height = window.innerHeight;
      const qtd = w < 700 ? 14 : 32;
      pontos = Array.from({ length: qtd }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.8 + 0.6,
        v: Math.random() * 0.45 + 0.18,
        f: Math.random() * Math.PI * 2
      }));
    };

    medir();
    window.addEventListener("resize", medir);

    (function passo(t = 0) {
      ctx.clearRect(0, 0, w, h);
      pontos.forEach(p => {
        p.y -= p.v;
        if (p.y < -12) {
          p.y = h + 12;
          p.x = Math.random() * w;
        }
        const x = p.x + Math.sin(t / 1500 + p.f) * 16;
        const brilho = 0.28 + 0.26 * Math.sin(t / 550 + p.f);
        ctx.fillStyle = `rgba(255, 140, 48, ${brilho * 0.16})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r * 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 204, 120, ${brilho})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(passo);
    })();
  }


  /* ========================================================================
     Bebidas e pizza com mais de um sabor
     ======================================================================== */
  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }

  function montarBebidas() {
    if (!bebidas.length || $("bebidas")) return;
    const bloco = el("section", "drinks-block");
    bloco.id = "bebidas";
    bloco.append(el("h3", "drinks-title", "Bebidas"));
    const grade = el("div", "drinks-grid");
    bebidas.forEach(b => {
      const card = el("div", "drink-card");

      const topo = el("div", "drink-top");
      const foto = el("div", "drink-photo");
      const icone = () => foto.replaceChildren(el("span", "drink-emoji", "🥤"));
      if (b.foto) {
        const img = new Image();
        img.src = `img/bebidas/${b.foto}`;
        img.alt = b.nome;
        img.loading = "lazy";
        img.onerror = icone;
        foto.append(img);
      } else {
        icone();
      }
      topo.append(foto, el("strong", "drink-name", b.nome));

      const tams = obterTamanhos(b);
      let tamSel = tams.length ? tams[0][0] : "";
      let precoSel = tams.length ? Number(tams[0][1]) : 0;
      const chips = el("div", "drink-sizes");
      tams.forEach(([nomeTam, valor], i) => {
        const chip = el("button", "size-chip" + (i === 0 ? " active" : ""));
        chip.type = "button";
        chip.append(el("span", "", nomeTam), el("strong", "", formatarMoedaCurta(valor)));
        chip.addEventListener("click", () => {
          chips.querySelectorAll(".size-chip").forEach(c => c.classList.remove("active"));
          chip.classList.add("active");
          tamSel = nomeTam;
          precoSel = Number(valor);
        });
        chips.append(chip);
      });

      const btn = el("button", "btn-add-bag", "+ Adicionar à sacola");
      btn.type = "button";
      btn.addEventListener("click", () => adicionarNaSacola({ nome: b.nome, img: "", foto: b.foto || "", tipo: "bebida" }, tamSel, precoSel));

      card.append(topo, chips, btn);
      grade.append(card);
    });
    bloco.append(grade);
    const ref = document.querySelector(".menu-footer");
    if (ref) ref.before(bloco); else $("grade")?.after(bloco);
  }

  function iniciarMisto() {
    if (!sabores.length) return;
    const NOMES = { P: "Pequena", M: "Média", G: "Grande" };
    const MAX = { P: 2, M: 2, G: 3 };
    let tam = "M";
    let escolhidos = [];

    // Convite no cardápio
    const promo = el("div", "mix-promo");
    const promoTxt = el("div");
    promoTxt.append(el("strong", "", "Quer mais de um sabor?"), el("span", "", "Pequena e média: até 2 sabores. Grande: até 3."));
    const abrirBtn = el("button", "btn btn-gold btn-sm", "Montar pizza");
    abrirBtn.type = "button";
    promo.append(promoTxt, abrirBtn);
    const ancora = document.querySelector(".menu-tools");
    if (ancora) ancora.after(promo); else $("grade")?.before(promo);

    // Janela
    const modal = el("div", "mix-modal");
    modal.hidden = true;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Montar pizza com mais sabores");
    const folha = el("div", "mix-sheet");

    const topo = el("div", "mix-head");
    const fechar = el("button", "icon-close", "✕");
    fechar.type = "button";
    fechar.setAttribute("aria-label", "Fechar");
    topo.append(el("h3", "", "Monte sua pizza"), fechar);

    const controles = el("div", "mix-controls");
    const tamanhosEl = el("div", "mix-sizes");
    const infoEl = el("p", "mix-info");
    const escolhidosEl = el("div", "mix-picked");
    const busca = el("input", "mix-search");
    busca.type = "search";
    busca.placeholder = "Buscar sabor ou ingrediente";
    busca.setAttribute("aria-label", "Buscar sabor");
    controles.append(tamanhosEl, infoEl, escolhidosEl, busca);

    const lista = el("div", "mix-list");

    const rodape = el("div", "mix-foot");
    const totalEl = el("div", "mix-total");
    const addBtn = el("button", "btn btn-gold", "Adicionar à sacola");
    addBtn.type = "button";
    rodape.append(totalEl, addBtn);

    folha.append(topo, controles, lista, rodape);
    modal.append(folha);
    document.body.append(modal);

    const precoDe = (s, t = tam) => Number(s.tamanhos && s.tamanhos[t]) || 0;
    const totalAtual = () => escolhidos.reduce((m, s) => Math.max(m, precoDe(s)), 0);

    function desenharTamanhos() {
      tamanhosEl.replaceChildren();
      Object.keys(NOMES).forEach(t => {
        const b = el("button", "size-chip" + (t === tam ? " active" : ""));
        b.type = "button";
        b.append(el("span", "", NOMES[t]), el("small", "", `até ${MAX[t]} sabores`));
        b.addEventListener("click", () => {
          tam = t;
          if (escolhidos.length > MAX[t]) {
            escolhidos = escolhidos.slice(0, MAX[t]);
            avisar(`A ${NOMES[t].toLowerCase()} aceita até ${MAX[t]} sabores.`);
          }
          desenhar();
        });
        tamanhosEl.append(b);
      });
    }

    function desenharEscolhidos() {
      infoEl.textContent = `Sabores escolhidos: ${escolhidos.length} de ${MAX[tam]}`;
      escolhidosEl.replaceChildren();
      escolhidos.forEach(s => {
        const chip = el("button", "mix-chip", `${s.nome} ✕`);
        chip.type = "button";
        chip.setAttribute("aria-label", `Remover ${s.nome}`);
        chip.addEventListener("click", () => {
          escolhidos = escolhidos.filter(x => x !== s);
          desenhar();
        });
        escolhidosEl.append(chip);
      });
    }

    function desenharLista() {
      const rolagem = lista.scrollTop;
      const termo = busca.value.trim().toLocaleLowerCase("pt-BR");
      lista.replaceChildren();
      sabores
        .filter(s => `${s.num ?? ""} ${s.nome} ${s.itens} ${s.cat}`.toLocaleLowerCase("pt-BR").includes(termo))
        .forEach(s => {
          const marcado = escolhidos.includes(s);
          const linha = el("button", "mix-row" + (marcado ? " on" : ""));
          linha.type = "button";
          linha.setAttribute("aria-pressed", String(marcado));
          const txt = el("span", "mix-row-txt");
          txt.append(el("strong", "", `${s.num ? s.num + "º " : ""}${s.nome}`), el("small", "", s.itens));
          linha.append(txt, el("em", "", formatarMoedaCurta(precoDe(s))), el("b", "", marcado ? "✓" : "+"));
          linha.addEventListener("click", () => {
            if (marcado) {
              escolhidos = escolhidos.filter(x => x !== s);
            } else if (escolhidos.length >= MAX[tam]) {
              avisar(`Esta pizza aceita até ${MAX[tam]} sabores. Remova um para trocar.`);
              return;
            } else {
              escolhidos.push(s);
            }
            desenhar();
          });
          lista.append(linha);
        });
      if (!lista.children.length) lista.append(el("p", "mix-empty", "Nenhum sabor encontrado."));
      lista.scrollTop = rolagem;
    }

    function desenharRodape() {
      const pronto = escolhidos.length >= 2;
      addBtn.disabled = !pronto;
      addBtn.textContent = pronto ? "Adicionar à sacola" : "Escolha pelo menos 2 sabores";
      totalEl.replaceChildren();
      if (escolhidos.length) {
        totalEl.append(el("strong", "", formatarMoeda(totalAtual()) || "Valor a confirmar"), el("small", "", "vale o preço do sabor mais caro"));
      } else {
        totalEl.append(el("small", "", `Pizza ${NOMES[tam].toLowerCase()}`));
      }
    }

    function desenhar() {
      desenharTamanhos();
      desenharEscolhidos();
      desenharLista();
      desenharRodape();
    }

    function abrir() {
      modal.hidden = false;
      desenhar();
      fechar.focus();
    }

    function fecharModal() {
      modal.hidden = true;
    }

    abrirBtn.addEventListener("click", abrir);
    fechar.addEventListener("click", fecharModal);
    modal.addEventListener("click", e => { if (e.target === modal) fecharModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) fecharModal(); });
    busca.addEventListener("input", desenharLista);

    addBtn.addEventListener("click", () => {
      if (escolhidos.length < 2) return;
      const nome = `${escolhidos.length} sabores: ${escolhidos.map(s => s.nome).join(" + ")}`;
      adicionarNaSacola({ nome, img: escolhidos[0].img, tipo: "misto" }, tam, totalAtual());
      escolhidos = [];
      busca.value = "";
      fecharModal();
    });
  }

  /* ========================================================================
     Eventos Globais e Inicialização
     ======================================================================== */
  document.addEventListener("click", e => {
    const pedirBtn = e.target.closest("[data-pedir]");
    if (pedirBtn) {
      e.preventDefault();
      pedirDireto(pedirBtn.dataset.pedir);
    }
  });

  $("busca")?.addEventListener("input", renderizarCardapio);
  $("limparBusca")?.addEventListener("click", () => {
    const input = $("busca");
    if (input) {
      input.value = "";
      renderizarCardapio();
      input.focus();
    }
  });

  $("verTodosSabores")?.addEventListener("click", () => {
    const termo = ($("busca")?.value || "").trim();
    if (categoria !== "Todas" || termo !== "") {
      if ($("busca")) $("busca").value = "";
      categoria = "Todas";
      mostrarTodos = true;
      montarFiltros();
    } else {
      mostrarTodos = !mostrarTodos;
    }
    renderizarCardapio();
    if (!mostrarTodos) {
      $("cardapio")?.scrollIntoView({ behavior: calmo ? "auto" : "smooth", block: "start" });
    }
  });

  $("abrirSacola")?.addEventListener("click", abrirDrawerSacola);
  $("sacolaFlutuante")?.addEventListener("click", abrirDrawerSacola);
  $("fecharSacola")?.addEventListener("click", fecharDrawerSacola);
  $("sacolaBackdrop")?.addEventListener("click", fecharDrawerSacola);
  $("heroMontarPedido")?.addEventListener("click", () => {
    if (sacola.length > 0) {
      abrirDrawerSacola();
    } else {
      $("cardapio")?.scrollIntoView({ behavior: calmo ? "auto" : "smooth" });
    }
  });

  $("limparSacola")?.addEventListener("click", () => {
    sacola = [];
    salvarSacola();
    atualizarSacolaUI();
    avisar("Sacola esvaziada.");
  });

  $("finalizarWhatsApp")?.addEventListener("click", enviarSacolaWhatsApp);

  document.querySelectorAll(".mode-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".mode-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      modalidade = pill.dataset.mode || "Entrega";
    });
  });

  montarFiltros();
  renderizarCardapio();
  montarBebidas();
  iniciarMisto();
  atualizarSacolaUI();
  iniciarRoleta();
  configurarLoja();
  iniciarHero();
  iniciarNavegacao();
  iniciarLightbox();
  iniciarRevelacao();
  iniciarBrasas();
})();
