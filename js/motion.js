(() => {
  const $ = id => document.getElementById(id);
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let relogio;
  function avisar(msg) {
    $("aviso").textContent = msg; $("aviso").classList.add("on");
    clearTimeout(relogio); relogio = setTimeout(() => $("aviso").classList.remove("on"), 4500);
  }
  function pedir(sabor) {
    const texto = sabor ? `Olá! Quero pedir uma pizza de ${sabor}.` : "Olá! Quero fazer um pedido.";
    const zap = LOJA.whatsapp.replace(/\D/g, "");
    if (zap.length >= 12) return open(`https://wa.me/${zap}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    const falhou = () => avisar("O WhatsApp ainda não foi cadastrado.");
    navigator.clipboard ? navigator.clipboard.writeText(texto).then(() => avisar("Mensagem de pedido copiada. O WhatsApp da pizzaria ainda não foi cadastrado."), falhou) : falhou();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pedir]");
    if (b) { e.preventDefault(); pedir(b.dataset.pedir); }
  });

  const ver = new IntersectionObserver(l => l.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("visivel"); ver.unobserve(e.target); }
  }), {threshold: .15});
  const preparar = () => document.querySelectorAll(".menu-card:not([data-ok])").forEach((c, i) => {
    c.dataset.ok = 1;
    const b = document.createElement("button");
    b.type = "button"; b.className = "pedir"; b.textContent = "Pedir esta pizza";
    b.dataset.pedir = c.querySelector("h3").textContent;
    c.querySelector(".menu-card-body").append(b);
    c.style.transitionDelay = `${i % 3 * 60}ms`;
    c.addEventListener("transitionend", () => c.style.transitionDelay = "", {once: true});
    ver.observe(c);
    if (calmo || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    c.onpointermove = e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-8px)`;
    };
    c.onpointerleave = () => c.style.transform = "";
  });
  new MutationObserver(preparar).observe($("grade"), {childList: true});
  preparar();

  document.querySelector(".menu-all-link").addEventListener("click", () => {
    $("busca").value = ""; $("cats").querySelector("button").click();
  });

  // profundidade: cada camada se move conforme o mouse
  if (!calmo && matchMedia("(pointer: fine)").matches) {
    const camadas = $("palco3d").querySelectorAll("[data-z]");
    $("inicio").addEventListener("pointermove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      camadas.forEach(c => { const z = +c.dataset.z; c.style.transform = `translate(${x * z}px, ${y * z}px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`; });
    });
  }
})();

// brasas do forno subindo ao fundo
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tela = document.createElement("canvas"); tela.id = "brasas"; tela.setAttribute("aria-hidden", "true");
  document.body.prepend(tela);
  const c = tela.getContext("2d");
  let w, h, pontos;
  const medir = () => {
    w = tela.width = innerWidth; h = tela.height = innerHeight;
    pontos = Array.from({length: w < 700 ? 18 : 40}, () => ({x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2 + .6, v: Math.random() * .5 + .2, f: Math.random() * 6.28}));
  };
  medir(); addEventListener("resize", medir);
  (function passo(t = 0) {
    c.clearRect(0, 0, w, h);
    pontos.forEach(p => {
      p.y -= p.v; if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      const x = p.x + Math.sin(t / 1400 + p.f) * 18, brilho = .35 + .3 * Math.sin(t / 500 + p.f);
      c.fillStyle = `rgba(255,150,50,${brilho * .18})`; c.beginPath(); c.arc(x, p.y, p.r * 4, 0, 6.29); c.fill();
      c.fillStyle = `rgba(255,200,110,${brilho})`; c.beginPath(); c.arc(x, p.y, p.r, 0, 6.29); c.fill();
    });
    requestAnimationFrame(passo);
  })();
})();

// barra de progresso e entrada dos títulos
(() => {
  const barra = document.createElement("div"); barra.id = "progresso"; document.body.append(barra);
  addEventListener("scroll", () => barra.style.transform = `scaleX(${scrollY / (document.documentElement.scrollHeight - innerHeight)})`, {passive: true});
  addEventListener("load", () => {
    const ver = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add("entra"); ver.unobserve(e.target); } }), {threshold: .5});
    document.querySelectorAll("main h2").forEach(t => ver.observe(t));
  });
})();
