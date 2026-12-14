// portada: intro, espiral, agentes y tarjeta
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 1. intro: las mitades de la pantalla se transforman en las dos piezas de la Z */
// el giro del teléfono mueve la luz de la tarjeta, como si fuera real (solo en celular, nunca con mouse)
let tilt = null;
function trackTilt() {
  addEventListener("deviceorientation", e => {
    if (e.beta == null || e.gamma == null) return;
    tilt = [Math.max(-1, Math.min(1, e.gamma / 35)), Math.max(-1, Math.min(1, (e.beta - 45) / 35))];
  });
}
if (matchMedia("(pointer:coarse)").matches) {
  // en iPhone hay que pedir permiso, y solo se puede pedir en respuesta a un toque
  if (typeof DeviceOrientationEvent?.requestPermission === "function") {
    const ask = () => { DeviceOrientationEvent.requestPermission().then(r => r === "granted" && trackTilt()).catch(() => {}); removeEventListener("pointerdown", ask); };
    addEventListener("pointerdown", ask, { once: true });
  } else trackTilt();
}

let closing = false, introDone = false;
function closeIntro() {
  if (closing) return;
  closing = introDone = true;
  $("intro").classList.add("leaving");
  document.body.classList.add("entered");
  setTimeout(() => $("intro").remove(), calm ? 0 : 1200);
}
function playIntro() {
  const W = innerWidth, H = innerHeight, mid = H / 2, tri = Math.min(H * .22, W * .24);
  const svg = $("shapes"), [up, down] = svg.querySelectorAll("path");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.querySelectorAll("rect").forEach((r, i) => {
    r.setAttribute("y", i * mid); r.setAttribute("width", W); r.setAttribute("height", mid + 1);
  });
  // la pieza de arriba: mismos puntos en los dos estados; la de abajo es su giro de 180°
  const corner = Array.from({ length: 9 }, (_, i) => (i / 8 - 1) * Math.PI / 2);
  const split = [[0, 0], ...corner.map(() => [W, 0]), [W, mid], [W * .9, mid], [W * .74, mid - tri], [W * .56, mid],
                 [W * .44, mid], [W * .26, mid + tri], [W * .1, mid], [0, mid]];
  const size = Math.min(W * .5, H * .36) / 196, cx = W / 2, cy = H * .42;
  const logo = [[36, 40], ...corner.map(a => [172 + 48 * Math.cos(a), 88 + 48 * Math.sin(a)]), [220, 88], [220, 88], [220, 88], [220, 88],
                [220, 88], [164, 130.5], [129, 84.5], [36, 84]].map(([x, y]) => [cx + (x - 128) * size, cy + (y - 128) * size]);
  const shapes = [split, logo];
  const turned = [split.map(([x, y]) => [W - x, H - y]), logo.map(([x, y]) => [2 * cx - x, 2 * cy - y])];
  const draw = ([from, to], t, shift) => "M" + from.map(([x, y], i) => `${x + (to[i][0] - x) * t} ${y + (to[i][1] - y) * t + shift}`).join("L") + "Z";
  const clamp = v => Math.min(1, Math.max(0, v));
  const out = v => 1 - (1 - v) ** 4, inOut = v => v < .5 ? 8 * v ** 4 : 1 - (-2 * v + 2) ** 4 / 2;

  const name = $("logo"), text = name.textContent, glyphs = "ABCDEFGHKLMNPRSTVXZ0123456789#/<>*";
  name.textContent = "";
  const letters = [...text].map(c => { const s = name.appendChild(document.createElement("span")); s.textContent = c; return s; });
  letters.forEach(s => s.style.width = s.getBoundingClientRect().width + "px");
  letters.forEach(s => s.style.visibility = "hidden");

  let start = null, swap = 0;
  (function step(now) {
    if (introDone) return;
    start ??= now;
    const t = now - start;
    const enter = (1 - out(clamp(t / 900))) * (mid + tri);
    const morph = inOut(clamp((t - 1500) / 1200));
    const apart = Math.sin(morph * Math.PI) * H * .09;
    up.setAttribute("d", draw(shapes, morph, -enter - apart));
    down.setAttribute("d", draw(turned, morph, enter + apart));
    // scramble: cada letra prueba signos hasta quedar en su lugar
    const change = now - swap > 45;
    if (change) swap = now;
    letters.forEach((s, i) => {
      const since = t - 2600 - i * 60;
      if (since < 0 || text[i] === " ") { if (text[i] === " " && since >= 0) s.style.visibility = ""; return; }
      s.style.visibility = "";
      const busy = since < 520;
      s.classList.toggle("busy", busy);
      if (!busy) s.textContent = text[i];
      else if (change) s.textContent = glyphs[Math.random() * glyphs.length | 0];
    });
    if (t > 4700) closeIntro(); else requestAnimationFrame(step);
  })(performance.now());
}
$("skip").onclick = closeIntro;
// la intro se ve una vez por visita; agregando ?intro a la dirección se repite
let seenIntro = false;
try { seenIntro = sessionStorage.getItem("intro"); sessionStorage.setItem("intro", "1"); } catch {}
if (!location.search.includes("intro") && (seenIntro || calm || location.hash)) { $("intro").remove(); document.body.classList.add("entered"); }
else document.fonts.load("800 80px Display").finally(playIntro);

/* 2. espiral: dos vueltas de tarjetas 4:5, cada una lleva a su sección */
const works = [["cafe.jpg","Café Martínez","/videos/"],["p/locatio-2.webp","Locatio","/apps/#locatio"],["jamon.jpg","Clip viral","/videos/#viral"],
  ["p/calcu3d-1.webp","Calcu 3D","/3d/#calcu3d"],["ara.jpg","Obra Ara Duette","/videos/"],["p/juntadita-1.webp","Juntadita","/apps/#juntadita"],["duramen.jpg","Duramen","/videos/"],
  ["p/echoes-1.webp","Echoes of Death","/juegos/#echoes"],["hernan.jpg","Video educativo","/videos/"],["p/porDondeEmpiezo-2.webp","Por Dónde Empiezo","/apps/#porDondeEmpiezo"],
  ["kaikyo.jpg","Kaikyo","/videos/"],["p/encuadre-1.webp","Encuadre","/como-trabajo/#encuadre"]];
const cards = [...works, ...works].map(([src, name, href], i) => {
  const d = $("ring").appendChild(document.createElement("a"));
  d.className = "orb"; d.href = href; d.draggable = false;
  // la segunda vuelta repite: fuera del teclado y del lector
  if (i >= works.length) { d.tabIndex = -1; d.setAttribute("aria-hidden", "true"); }
  d.innerHTML = `<img src="/media/${src}" alt="" draggable="false"><span>${name}</span>`;
  return d;
});
function layout() {
  const small = innerWidth < 800, w = small ? 140 : 236, radius = small ? 250 : Math.min(innerWidth * .42, 540);
  // separación entre tarjetas apenas mayor que su ancho
  const angle = w * 1.08 / radius * 180 / Math.PI, rise = w * 1.3 / (360 / angle);
  $("ring").style.setProperty("--w", w + "px");
  cards.forEach((c, i) => c.style.transform = `translateY(${(i - cards.length / 2) * rise}px) rotateY(${i * angle}deg) translateZ(${radius}px)`);
  return radius;
}
let radius = layout();
addEventListener("resize", () => radius = layout());
let mx = 0, my = 0, spin = 0, drag = 0, last = null, moved = 0;
$("stick").onpointerdown = e => { last = e.clientX; moved = 0; };
// arrastrar no debe abrir la tarjeta
$("ring").addEventListener("click", e => { if (moved > 8) e.preventDefault(); });
addEventListener("pointerup", () => last = null);
addEventListener("pointermove", e => {
  mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
  if (last !== null) { moved += Math.abs(e.clientX - last); drag += (e.clientX - last) * .25; last = e.clientX; }
});
let ry = 0, rx = 0;

/* 3. agentes: cada uno trabaja solo y en paralelo */
const canvas = $("canvas"), blocks = [...canvas.querySelectorAll(".blk")], send = canvas.querySelector(".send");
canvas.querySelectorAll("[data-type]").forEach(el => el.innerHTML = [...el.textContent].map(c => `<span class="ch on">${c}</span>`).join(""));
const colors = { "Diseño": "var(--lime)", "Código": "var(--sky)", "Video": "var(--pink)", "3D": "#b79bff" };
const EASE = "cubic-bezier(.65,0,.25,1)";
let run = 0;
const stale = () => Object.assign(new Error("otra corrida"), { stale: true });
function agent(name, id) {
  const el = canvas.appendChild(document.createElement("div"));
  el.className = "cur"; el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--c", colors[name]);
  el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 3l16 7-7 2-3 8z"/></svg><b>${name}<em></em></b>`;
  let x = 0, y = 0;
  const check = () => { if (id !== run) throw stale(); };
  const wait = ms => new Promise(r => setTimeout(r, ms)).then(check);
  const say = text => el.querySelector("em").textContent = text ? " " + text : "";
  // posición de un punto (0 a 1) dentro de un elemento, medida desde el lienzo
  const at = (node, px = .5, py = .5) => {
    const a = node.getBoundingClientRect(), b = canvas.getBoundingClientRect();
    return [a.left - b.left + a.width * px, a.top - b.top + a.height * py];
  };
  const go = async ([nx, ny], ms = 650) => {
    const from = `translate(${x}px,${y}px)`;
    x = nx; y = ny; el.style.transform = `translate(${x}px,${y}px)`;
    await el.animate([{ transform: from }, { transform: el.style.transform }], { duration: ms, easing: EASE }).finished;
    check();
  };
  const select = node => { node.style.setProperty("--sel", colors[name]); node.classList.add("sel"); };
  return {
    el, wait, say, go, at, select,
    place(px, py) { x = px; y = py; el.style.transform = `translate(${x}px,${y}px)`; },
    async click(node) { await go(at(node)); el.classList.add("press"); await wait(160); el.classList.remove("press"); },
    async draw(node) {
      say("dibuja"); await go(at(node, 0, 0)); el.classList.add("press");
      node.classList.remove("hidden"); select(node);
      node.animate([{ clipPath: "inset(-12px 100% 100% -12px)" }, { clipPath: "inset(-12px -12px -12px -12px)" }], { duration: 800, easing: EASE });
      await go(at(node, 1, 1), 800); el.classList.remove("press"); await wait(200); node.classList.remove("sel");
    },
    async drag(node, dx, dy) {
      say("arrastra"); const [cx, cy] = at(node);
      await go([cx + dx, cy + dy]); el.classList.add("press"); select(node); node.classList.remove("hidden");
      node.animate([{ translate: `${dx}px ${dy}px`, rotate: "6deg", scale: 1.06 }, { translate: "0 0", rotate: "0deg", scale: 1 }], { duration: 1000, easing: EASE });
      await go([cx, cy], 1000); el.classList.remove("press"); say("coloca");
      node.animate([{ scale: 1.05 }, { scale: 1 }], { duration: 420, easing: "cubic-bezier(.2,1.6,.3,1)" });
      await wait(350); node.classList.remove("sel");
    },
    async type(root) {
      say("escribe");
      for (const target of root.matches("[data-type]") ? [root] : root.querySelectorAll("[data-type]")) {
        await go(at(target, 0, 1), 320);
        for (const ch of target.children) {
          ch.classList.add("on", "caret"); await wait(18); ch.classList.remove("caret");
        }
      }
    },
  };
}
async function build() {
  const id = ++run;
  canvas.querySelectorAll(".cur").forEach(c => c.remove());
  canvas.querySelectorAll("*").forEach(n => { n.getAnimations().forEach(a => a.cancel()); n.classList.remove("sel", "painted", "turned"); });
  canvas.querySelectorAll(".ch").forEach(c => c.classList.remove("on", "caret"));
  canvas.querySelector(".scrub i").style.removeProperty("--v");
  if (calm) { canvas.querySelectorAll(".ch").forEach(c => c.classList.add("on")); canvas.querySelectorAll(".acc,.send").forEach(n => n.classList.add("painted")); return; }
  [...blocks, send].forEach(n => n.classList.add("hidden"));
  const W = canvas.offsetWidth, H = canvas.offsetHeight;
  const [design, code, video, solid] = ["Diseño", "Código", "Video", "3D"].map(n => agent(n, id));
  design.place(-20, H * .3); code.place(W - 40, -10); video.place(W * .1, H - 20); solid.place(W - 30, H * .8);
  const acc = canvas.querySelector("h2 .acc"), url = canvas.querySelector(".url"), cube = canvas.querySelector(".cube"), scrub = canvas.querySelector(".scrub");
  const [web, apps, vid, graphic, three] = blocks;
  const jobs = [
    async () => { await design.type(canvas.querySelector("h2")); await design.draw(web); await design.type(web);
      design.say("modifica"); design.select(acc); await design.click(acc); acc.classList.add("painted"); await design.wait(600); acc.classList.remove("sel"); },
    async () => { await code.type(url); await code.drag(apps, W * .3, -90); await code.type(apps);
      await code.drag(send, W * .45, 30); code.say("modifica"); await code.click(send); send.classList.add("painted"); },
    async () => { await video.wait(700); await video.draw(vid); await video.type(vid);
      video.say("ajusta"); await video.go(video.at(scrub, .08, .5)); video.el.classList.add("press"); scrub.firstElementChild.style.setProperty("--v", "78%");
      await video.go(video.at(scrub, .78, .5), 1200); video.el.classList.remove("press"); },
    async () => { await solid.wait(1500); await solid.drag(graphic, W * .25, 120); await solid.type(graphic); await solid.drag(three, W * .2, -140); await solid.type(three);
      solid.say("gira"); solid.select(cube); await solid.click(cube); cube.classList.add("turned"); await solid.wait(900); cube.classList.remove("sel"); },
  ];
  await Promise.all(jobs.map(j => j().catch(e => { if (!e.stale) throw e; })));
  if (id !== run) return;
  // terminado: se quedan a un costado
  [design, code, video, solid].forEach((a, i) => { a.say("listo"); a.go([W - 90 - i * 85, H - 34], 900).catch(() => {}); });
}
$("replay").onclick = build;
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); build(); } }, { threshold: .2 }).observe(canvas);
if (!calm) [...blocks, send].forEach(n => n.classList.add("hidden"));

/* 4. tarjeta: el puntero la inclina; la luz orbita sola por fuera */
const tcg = $("tcg"), wrap = $("wrap");
let flipped = false, aim = null, px = 0, py = 0, mix = .12;
function flip() {
  flipped = !flipped;
  tcg.style.transform = `rotateY(${flipped ? 180 : 0}deg)`;
  $("flip").setAttribute("aria-pressed", flipped);
  tcg.querySelector(".front").inert = flipped;
  tcg.querySelector(".back").inert = !flipped;
}
tcg.onclick = $("flip").onclick = flip;
wrap.onpointermove = e => {
  const r = wrap.getBoundingClientRect();
  aim = [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1];
};
wrap.onpointerleave = () => aim = null;
// en celular no hay "leave": soltar el dedo también libera el aim, para que vuelva a inclinar sola o con el giro del teléfono
wrap.onpointerup = wrap.onpointercancel = e => { if (e.pointerType !== "mouse") aim = null; };
function holo(t) {
  if (calm) return;
  const [ax, ay] = aim || tilt || [Math.sin(t / 1700) * .45, Math.cos(t / 2300) * .35];
  const move = Math.hypot(ax - px, ay - py);
  px += (ax - px) * .09; py += (ay - py) * .09;
  // quieta casi no hay holo; al inclinarla o moverla aparece
  mix += ((aim ? Math.min(1, .3 + Math.hypot(px, py) * .5 + move * 2) : .14) - mix) * .08;
  wrap.style.setProperty("--m", mix.toFixed(3));
  const a = t / 22 % 360, rad = a * Math.PI / 180;
  const s = wrap.style;
  s.setProperty("--a", a.toFixed(1) + "deg");
  s.setProperty("--lx", Math.sin(rad).toFixed(3)); s.setProperty("--ly", (-Math.cos(rad)).toFixed(3));
  s.setProperty("--px", px.toFixed(3)); s.setProperty("--py", py.toFixed(3));
  s.setProperty("--ry", (px * 12).toFixed(2) + "deg"); s.setProperty("--rx", (py * -9).toFixed(2) + "deg");
}

let cardInView = false;
new IntersectionObserver(([e]) => cardInView = e.isIntersecting).observe($("yo"));

(function frame(t) {
  t ||= 0; // el primer llamado no trae timestamp: sin esto spin daba NaN y el anillo quedaba frito para siempre
  if (cardInView) holo(t);
  const sec = $("obra").getBoundingClientRect();
  if (sec.bottom > 0) {
    const p = -sec.top / (sec.height - innerHeight);
    // bamboleo acotado cuando nadie toca el anillo: no un acumulador infinito (eso lo hacía girar sin parar)
    if (!calm && last === null) spin = Math.sin(t / 2600) * 24;
    ry += (spin + drag + p * 220 + mx * 40 - ry) * .08;
    rx += (-my * 12 - rx) * .08;
    $("ring").style.transform = `translateZ(${-radius}px) rotateX(${rx}deg) translateY(${(.5 - p) * (innerWidth < 800 ? 180 : 420) - (innerWidth < 800 ? 60 : 0)}px) rotateY(${ry}deg)`;
  }
  requestAnimationFrame(frame);
})();
