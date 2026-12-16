(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  let categoria = "Todas";
  const texto = valor => String(valor ?? "");

  function montarFiltros() {
    const cats = ["Todas", ...new Set(SABORES.map(s => s.cat))];
    const area = $("cats");
    area.replaceChildren();
    cats.forEach(cat => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "filter-btn" + (cat === categoria ? " active" : "");
      botao.textContent = cat;
      botao.setAttribute("aria-pressed", String(cat === categoria));
      botao.addEventListener("click", () => {
        categoria = cat;
        montarFiltros();
        renderizarCardapio();
      });
      area.append(botao);
    });
  }

  function renderizarCardapio() {
    const busca = $("busca").value.trim().toLocaleLowerCase("pt-BR");
    const grade = $("grade");
    grade.replaceChildren();
    const resultados = SABORES.filter(s =>
      (categoria === "Todas" || s.cat === categoria) &&
      `${s.nome} ${s.itens}`.toLocaleLowerCase("pt-BR").includes(busca)
    );

    resultados.forEach(s => {
      const card = document.createElement("article");
      card.className = "menu-card";

      const foto = document.createElement("div");
      foto.className = "menu-card-image";
      const img = document.createElement("img");
      img.src = `img/${s.img}.webp`;
      img.alt = `Pizza ${s.nome}`;
      img.loading = "lazy";
      img.onerror = () => { img.src = "img/destaque.png"; };
      foto.append(img);

      const categoriaTag = document.createElement("span");
      categoriaTag.className = "menu-card-cat";
      categoriaTag.textContent = s.cat;
      foto.append(categoriaTag);

      const corpo = document.createElement("div");
      corpo.className = "menu-card-body";
      const titulo = document.createElement("h3");
      titulo.textContent = s.nome;
      const descricao = document.createElement("p");
      descricao.textContent = s.itens;
      const detalhe = document.createElement("span");
      detalhe.className = "menu-card-detail";
      detalhe.textContent = "Consulte tamanhos e valores pelo WhatsApp";
      corpo.append(titulo, descricao, detalhe);
      card.append(foto, corpo);
      grade.append(card);
    });

    if (!resultados.length) {
      const vazio = document.createElement("p");
      vazio.className = "empty-menu";
      vazio.textContent = "Nenhuma pizza encontrada. Tente outro sabor.";
      grade.append(vazio);
    }
  }

  function configurarRedes() {
    const instagram = texto(LOJA.instagram).trim();
    const whatsapp = texto(LOJA.whatsapp).replace(/\D/g, "");
    const instagramLink = $("instagramLink");
    const whatsappLink = $("whatsappLink");
    let ativos = 0;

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

    $("socialNote").textContent = ativos
      ? "Use os canais oficiais acima para acompanhar e falar com a pizzaria."
      : "Os links oficiais do Instagram e WhatsApp precisam ser configurados em js/dados.js.";
  }

  $("busca").addEventListener("input", renderizarCardapio);

  const menu = $("menu");
  const nav = $("nav");
  menu.addEventListener("click", () => {
    const aberto = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(aberto));
    menu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }));

  const topo = $("topo");
  const atualizarTopo = () => topo.classList.toggle("scrolled", window.scrollY > 35);
  atualizarTopo();
  window.addEventListener("scroll", atualizarTopo, { passive: true });

  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduzido) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    }), { threshold: .12 });
    document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
  }

  montarFiltros();
  renderizarCardapio();
  configurarRedes();
})();
