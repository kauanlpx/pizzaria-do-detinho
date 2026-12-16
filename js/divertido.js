(() => {
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = `
.roleta{display:flex;flex-wrap:wrap;gap:48px;align-items:center;justify-content:center;padding:88px 6%;overflow:hidden;color:#fff;background:radial-gradient(circle at 30% 50%,#7a1a12,#0d0d0e 65%)}
.roleta .info{max-width:380px}.roleta h2{font:900 clamp(38px,5vw,64px)/1.05 var(--serif);margin:0 0 16px}
.roleta button{min-height:52px;padding:0 28px;margin:8px 8px 0 0;border:0;border-radius:99px;background:#d8ad55;color:#111;font:700 16px var(--sans);cursor:pointer;transition:transform .16s cubic-bezier(.23,1,.32,1)}
button:active{transform:scale(.97)}.roleta strong{display:block;min-height:40px;margin-top:20px;font:900 28px var(--serif);color:#f0c977}
.mesa{position:relative;width:min(460px,86vw);aspect-ratio:1}
.mesa::before{content:"";position:absolute;z-index:2;top:-14px;left:50%;margin-left:-18px;border:18px solid transparent;border-top:34px solid #fff;filter:drop-shadow(0 4px 4px #0008)}
#roda{position:absolute;inset:0;overflow:hidden;border-radius:50%;box-shadow:0 0 0 10px #d8ad55,0 30px 60px #000a;cursor:grab;touch-action:none;user-select:none}
#roda div{position:absolute;inset:0;clip-path:polygon(50% 50%,17% -7%,83% -7%)}
#roda img{position:absolute;left:14%;top:-4%;width:72%;height:56%;object-fit:cover;pointer-events:none}
#roda span{position:absolute;top:8%;left:50%;transform:translateX(-50%);padding:2px 10px;border-radius:99px;background:#000c;font:700 13px var(--sans);white-space:nowrap}
#subir{position:fixed;right:18px;bottom:18px;z-index:30;width:64px;height:64px;padding:0;border:0;background:none;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s}
#subir.on{opacity:1;visibility:visible}#subir img{width:100%}
.pedaco{position:fixed;z-index:40;width:42px;pointer-events:none}
.disco{cursor:pointer}
.gallery-grid figure{animation:none!important;clip-path:inset(14% round 14px);opacity:0;transition:clip-path .8s cubic-bezier(.23,1,.32,1),opacity .5s ease}
.gallery-grid figure.ver{clip-path:inset(0 round 14px);opacity:1}
.gallery-grid img{filter:brightness(1.12)}
#sobre{padding-top:72px;padding-bottom:72px;min-height:0}
@media(prefers-reduced-motion:reduce){.gallery-grid figure{clip-path:none;transition:opacity .4s}}`;
document.head.append(Object.assign(document.createElement("style"), {textContent: css}));

function chuva(x, y, n) {
  if (calmo) return;
  for (let i = 0; i < n; i++) {
    const p = new Image(), a = Math.random() * 6.28, d = 80 + Math.random() * 180;
    p.src = `img/${["tomate","brocolis","azeitona"][i % 3]}.png`; p.className = "pedaco"; p.alt = "";
    p.style.left = x - 21 + "px"; p.style.top = y - 21 + "px"; document.body.append(p);
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
    p.animate([{transform:"scale(.6)"},{transform:`translate(${dx}px,${dy - 60}px) rotate(${dx}deg)`, offset:.55, opacity:1},{transform:`translate(${dx * 1.3}px,${dy + 140}px) rotate(${dx * 2}deg)`, opacity:0}],
      {duration: 900 + Math.random() * 300, easing:"cubic-bezier(.23,1,.32,1)", fill:"forwards"}).onfinish = () => p.remove();
  }
}

// toque na pizza do banner
const disco = document.querySelector(".disco");
if (disco) disco.addEventListener("click", e => {
  chuva(e.clientX, e.clientY, 15);
  if (!calmo) disco.animate([{rotate:"0deg", scale:1},{scale:1.06, offset:.4},{rotate:"360deg", scale:1}], {duration:900, easing:"cubic-bezier(.77,0,.175,1)"});
});

// roleta de sabores
const sec = document.createElement("section"), passo = 360 / SABORES.length;
sec.className = "roleta"; sec.id = "roleta";
sec.innerHTML = `<div class="mesa"><div id="roda"></div></div><div class="info"><h2>Não sabe qual pedir?</h2><p>Arraste a roleta com força ou toque no botão. A sorte escolhe o sabor.</p><button type="button" id="girar">Girar a roleta</button><button type="button" id="querer" data-pedir="" hidden>Pedir esta pizza</button><strong aria-live="polite"></strong></div>`;
document.getElementById("cardapio").after(sec);
const roda = sec.querySelector("#roda"), saida = sec.querySelector("strong"), querer = sec.querySelector("#querer");
SABORES.forEach((s, i) => {
  const f = document.createElement("div"); f.style.rotate = i * passo + "deg";
  f.innerHTML = `<img src="img/${s.img}.webp" alt="" draggable="false"><span>${s.nome}</span>`; roda.append(f);
});
let ang = 0, vel = 0, quadro, antes, pega = null;
const pintar = () => roda.style.transform = `rotate(${ang}deg)`;
function revelar() {
  const n = SABORES.length, i = ((Math.round(-ang / passo) % n) + n) % n;
  saida.textContent = "Deu " + SABORES[i].nome + "!"; querer.dataset.pedir = SABORES[i].nome; querer.hidden = false;
  const r = roda.getBoundingClientRect(); chuva(r.left + r.width / 2, r.top + 20, 18);
}
function rodar(t) {
  const dt = Math.min(t - antes, 32); antes = t;
  if (Math.abs(vel) > .03) { ang += vel * dt; vel *= Math.pow(.998, dt); }
  else {
    const alvo = Math.round(ang / passo) * passo; ang += (alvo - ang) * Math.min(dt / 120, 1);
    if (Math.abs(alvo - ang) < .3) { ang = alvo; pintar(); return revelar(); }
  }
  pintar(); quadro = requestAnimationFrame(rodar);
}
function soltar(v) {
  cancelAnimationFrame(quadro); vel = v; querer.hidden = true; saida.textContent = "";
  if (calmo) { ang = Math.floor(Math.random() * SABORES.length) * passo; pintar(); return revelar(); }
  antes = performance.now(); quadro = requestAnimationFrame(rodar);
}
sec.querySelector("#girar").onclick = () => soltar(1.4 + Math.random() * 1.2);
const angulo = e => { const r = roda.parentElement.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
roda.onpointerdown = e => { cancelAnimationFrame(quadro); roda.setPointerCapture(e.pointerId); pega = {a: angulo(e), t: e.timeStamp, v: 0}; };
roda.onpointermove = e => {
  if (!pega) return;
  const a = angulo(e), d = ((a - pega.a + 540) % 360) - 180, dt = e.timeStamp - pega.t || 16;
  ang += d; pintar(); pega = {a, t: e.timeStamp, v: d / dt};
};
roda.onpointerup = roda.onpointercancel = e => { if (!pega) return; const v = e.timeStamp - pega.t > 80 ? 0 : pega.v; pega = null; soltar(Math.max(-3, Math.min(3, v))); };

// pizza que volta ao topo e gira com a rolagem
const subir = document.createElement("button");
subir.id = "subir"; subir.type = "button"; subir.setAttribute("aria-label", "Voltar ao topo");
subir.innerHTML = '<img src="img/destaque.png" alt="">'; document.body.append(subir);
subir.onclick = () => scrollTo({top: 0, behavior: calmo ? "auto" : "smooth"});
addEventListener("scroll", () => { subir.classList.toggle("on", scrollY > 600); if (!calmo) subir.firstChild.style.transform = `rotate(${scrollY * .2}deg)`; }, {passive: true});

const ver = new IntersectionObserver(l => l.forEach(e => e.isIntersecting && e.target.classList.add("ver")), {threshold: .2});
document.querySelectorAll(".gallery-grid figure").forEach((f, i) => { f.style.transitionDelay = i * 70 + "ms"; ver.observe(f); });
})();
