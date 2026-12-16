// Pizza 3D do banner. Sem WebGL ou internet, fica a foto.
(() => {
  if (!window.THREE || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const caixa = document.getElementById("cena3d"), leve = innerWidth < 700;
  let r; try { r = new THREE.WebGLRenderer({alpha:true, antialias:!leve}); } catch { return; }
  r.setPixelRatio(Math.min(devicePixelRatio, leve ? 1.25 : 2));
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 50); cam.position.z = 8;
  cena.add(new THREE.AmbientLight(0xfff0dd, .75));
  const luz = new THREE.DirectionalLight(0xffc27a, .7); luz.position.set(-3, 4, 5); cena.add(luz);
  const mat = c => new THREE.MeshStandardMaterial({color:c, roughness:.7});
  const tex = new THREE.TextureLoader().load(TEXTURA);
  const pizza = new THREE.Group(), disco = new THREE.Group();
  const topo = new THREE.Mesh(new THREE.CircleGeometry(2.35, 96), new THREE.MeshStandardMaterial({map:tex, transparent:true, alphaTest:.5, roughness:.65}));
  topo.position.z = .16;
  const massa = new THREE.Mesh(new THREE.CylinderGeometry(2.13, 2.05, .25, 96), mat(0xb8722f)); massa.rotation.x = Math.PI / 2;
  disco.add(massa, topo); pizza.add(disco); pizza.rotation.x = -.6; cena.add(pizza);
  const soltos = [], formas = [[new THREE.SphereGeometry(.16,16,8), 0x2f7d32, [1,.25,1.7]], [new THREE.TorusGeometry(.13,.06,10,20), 0x241a16, [1,1,1]], [new THREE.CylinderGeometry(.22,.22,.07,24), 0xc62828, [1,1,1]]];
  for (let i = 0; i < (leve ? 5 : 11); i++) {
    const [g, c, s] = formas[i % 3], m = new THREE.Mesh(g, mat(c)), a = i * 2.4;
    m.scale.set(...s); m.position.set(Math.cos(a) * 2.7, Math.sin(a) * 2.5, (i % 4) * .4 - .4); m.rotation.set(a, a, 0);
    m.userData.y = m.position.y; soltos.push(m); cena.add(m);
  }
  const bolha = document.createElement("canvas"); bolha.width = bolha.height = 64;
  const ctx = bolha.getContext("2d"), gr = ctx.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#fff0"); ctx.fillStyle = gr; ctx.fillRect(0,0,64,64);
  const mapa = new THREE.CanvasTexture(bolha);
  const nuvem = (n, tam, op) => Array.from({length:n}, () => {
    const p = new THREE.Sprite(new THREE.SpriteMaterial({map:mapa, transparent:true, opacity:op, depthWrite:false}));
    p.scale.setScalar(tam); p.position.set((Math.random()-.5)*4, (Math.random()-.5)*5, 1); cena.add(p); return p;
  });
  const vapor = nuvem(leve ? 6 : 14, 1.1, .07), farinha = nuvem(leve ? 20 : 60, .05, .6);
  let mx = 0, my = 0;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const medir = () => { const l = caixa.clientWidth; r.setSize(l, l); };
  caixa.innerHTML = ""; caixa.append(r.domElement); r.domElement.setAttribute("aria-label", "Pizza em 3D"); medir(); addEventListener("resize", medir);
  let visivel = true; new IntersectionObserver(e => visivel = e[0].isIntersecting).observe(caixa);
  r.setAnimationLoop(t => {
    if (!visivel) return;
    disco.rotation.z = t * .00012;
    pizza.rotation.y += (mx * .7 - pizza.rotation.y) * .05;
    pizza.rotation.x += (-.6 + my * .5 - pizza.rotation.x) * .05;
    soltos.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(t * .001 + i) * .15; m.rotation.x += .004; });
    vapor.forEach(p => { p.position.y += .008; if (p.position.y > 2.8) p.position.y = -.5; });
    farinha.forEach(p => { p.position.y -= .003; if (p.position.y < -2.8) p.position.y = 2.8; });
    r.render(cena, cam);
  });
})();
