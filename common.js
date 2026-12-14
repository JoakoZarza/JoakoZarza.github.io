// lo que comparten todas las páginas: tema, menú, puntero y vistas previas
(() => {
  const root = document.documentElement;
  document.getElementById("theme").onclick = () => {
    const name = root.dataset.theme === "claro" ? "ultravioleta" : "claro";
    root.dataset.theme = name;
    try { localStorage.setItem("tema", name); } catch {}
  };

  const here = document.querySelector(`nav a[href="${location.pathname.replace(/index\.html$/, "")}"]`);
  if (here) {
    here.setAttribute("aria-current", "page");
    // si la página actual está adentro de un grupo (Media/Herramientas), marcamos esa tab para orientarse sin abrirla
    const group = here.closest(".nav-sub")?.dataset.group;
    if (group) document.querySelector(`.nav-trigger[data-group="${group}"]`)?.classList.add("here");
  }

  // tab bar del celular: "Media" y "Herramientas" despliegan sus sub-secciones, una a la vez
  const nav = document.getElementById("nav-sec");
  if (nav) {
    const tabs = nav.querySelector(".nav-tabs");
    // el submenú se ancla justo arriba de la barra de tabs: medimos su alto real, no lo adivinamos
    const setTabsH = () => root.style.setProperty("--tabsh", tabs.offsetHeight + "px");
    setTabsH();
    addEventListener("resize", setTabsH);
    const closeAll = () => nav.querySelectorAll(".nav-trigger").forEach(b => {
      b.setAttribute("aria-expanded", "false");
      nav.querySelector(`.nav-sub[data-group="${b.dataset.group}"]`)?.classList.remove("open");
    });
    nav.querySelectorAll(".nav-trigger").forEach(btn => {
      const sub = nav.querySelector(`.nav-sub[data-group="${btn.dataset.group}"]`);
      btn.onclick = () => {
        const opening = btn.getAttribute("aria-expanded") !== "true";
        closeAll();
        if (opening) { btn.setAttribute("aria-expanded", "true"); sub.classList.add("open"); }
      };
    });
    nav.addEventListener("click", e => { if (e.target.closest(".nav-sub a")) closeAll(); });
    document.addEventListener("click", e => { if (!nav.contains(e.target)) closeAll(); });
    addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const seen = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  }), { threshold: .35 });
  document.querySelectorAll("video[data-auto]").forEach(v => seen.observe(v));
})();

// puntero: gota de lava en vidrio líquido, solo con mouse y con movimiento permitido
(() => {
  if (!matchMedia("(hover:hover) and (pointer:fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  const bubble = document.body.appendChild(document.createElement("div"));
  bubble.className = "bubble"; bubble.setAttribute("aria-hidden", "true");
  root.classList.add("has-lava");
  const lens = refraction(bubble);
  const mouse = { x: -200, y: -200 }, pos = { x: -200, y: -200 };
  let trail = 0, prev = null, merged = null;
  const drop = () => {
    const d = document.body.appendChild(document.createElement("i")), size = 5 + Math.random() * 11;
    d.className = "drop";
    d.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;animation-duration:${1 + Math.random()}s;animation-delay:${-Math.random() * 2}s`;
    const jx = (Math.random() - .5) * 20, jy = (Math.random() - .5) * 20;
    d.animate([{ transform: `translate(${pos.x + jx * .3}px,${pos.y + jy * .3}px) scale(1)`, opacity: .95 },
               { transform: `translate(${pos.x + jx}px,${pos.y + jy - 14}px) scale(.15)`, opacity: 0 }],
              { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => d.remove();
  };
  // sobre la barra: toma la forma del botón apuntado; entre botones queda un punto
  function merge(target) {
    const item = target.closest("header a, header button");
    const box = item?.getBoundingClientRect();
    merged = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : {};
    const w = box ? box.width : 8, h = box ? box.height : 8;
    bubble.classList.add("merged");
    bubble.style.width = w + "px"; bubble.style.height = h + "px";
    bubble.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
  }
  function release() {
    merged = null;
    bubble.classList.remove("merged");
    bubble.style.width = bubble.style.height = bubble.style.margin = "";
  }
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!prev) { pos.x = mouse.x; pos.y = mouse.y; }
    else trail += Math.hypot(mouse.x - prev.x, mouse.y - prev.y);
    prev = { x: mouse.x, y: mouse.y };
    bubble.classList.add("on");
    if (e.target.closest?.("header")) return merge(e.target);
    if (merged) release();
    if (trail > 24) { trail = 0; drop(); }
    bubble.classList.toggle("big-on", !!e.target.closest?.("a,button,input,.tcg"));
  });
  addEventListener("pointerdown", () => bubble.classList.add("down"));
  addEventListener("pointerup", () => bubble.classList.remove("down"));
  root.addEventListener("pointerleave", () => bubble.classList.remove("on"));
  (function follow() {
    const goal = merged ? { x: merged.x ?? mouse.x, y: merged.y ?? mouse.y } : mouse, k = merged ? .22 : .35;
    pos.x += (goal.x - pos.x) * k; pos.y += (goal.y - pos.y) * k;
    const dx = goal.x - pos.x, dy = goal.y - pos.y, stretch = merged ? 0 : Math.min(Math.hypot(dx, dy) / 110, .4), dir = Math.atan2(dy, dx);
    bubble.style.transform = `translate(${pos.x}px,${pos.y}px) rotate(${dir}rad) scale(${1 + stretch},${1 - stretch * .6}) rotate(${-dir}rad)`;
    lens(bubble.offsetWidth, bubble.offsetHeight);
    requestAnimationFrame(follow);
  })();
})();

// refracción con aberración cromática (solo Chromium acepta un filtro SVG en backdrop-filter)
function refraction(target) {
  if (!navigator.userAgentData?.brands.some(b => b.brand === "Chromium")) return () => {};
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const n = parent.appendChild(document.createElementNS(NS, tag));
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  const svg = el("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }, document.body);
  const filter = el("filter", { id: "lens", x: 0, y: 0, width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, svg);
  // mapa de lente: cuanto más cerca del borde, más dobla la imagen
  const c = document.createElement("canvas"), size = c.width = c.height = 64, ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + .5) / size * 2 - 1, dy = (y + .5) / size * 2 - 1, d = Math.hypot(dx, dy);
    const k = d > 1 ? 0 : d ** 3, i = (y * size + x) * 4;
    img.data.set([128 - (d ? dx / d : 0) * k * 127, 128 - (d ? dy / d : 0) * k * 127, 128, 255], i);
  }
  ctx.putImageData(img, 0, 0);
  const map = el("feImage", { href: c.toDataURL(), x: 0, y: 0, width: 29, height: 29, preserveAspectRatio: "none", result: "map" }, filter);
  const moves = [["r", 26, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"], ["g", 19, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
                 ["b", 12, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]].map(([name, scale, matrix]) => {
    const m = el("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale, xChannelSelector: "R", yChannelSelector: "G", result: `d${name}` }, filter);
    el("feColorMatrix", { in: `d${name}`, type: "matrix", values: matrix, result: name }, filter);
    return m;
  });
  el("feBlend", { in: "r", in2: "g", mode: "screen", result: "rg" }, filter);
  el("feBlend", { in: "rg", in2: "b", mode: "screen" }, filter);
  target.style.backdropFilter = "url(#lens) saturate(1.8) brightness(1.1)";
  let last = "";
  return (w, h) => {
    if (last === w + "x" + h) return;
    last = w + "x" + h;
    map.setAttribute("width", w); map.setAttribute("height", h);
  };
}

// un mensaje para quien abra la consola, no para una IA ni para un bot
console.log(
  "%cHola.", "font:800 26px sans-serif;color:#c8ff3d"
);
console.log(
  "No sé bien qué dice el código de esta web: lo hice con inteligencia artificial, de punta a punta.\n" +
  "No busco competir con quien programa de verdad ni hacerme pasar por uno. Al contrario: a quienes saben cosas que yo no sé, los respeto y los admiro.\n" +
  "La curiosidad me parece una virtud, y la IA una herramienta más, no un reemplazo de aprender. Sigo con ganas de aprender oficios nuevos y de hacer amigos en el camino.\n" +
  "Si llegaste hasta acá mirando el código: gracias por la curiosidad. Escribime si querés charlar."
);

// easter egg: 5 toques al logo activan un modo plano con cotas reales.
// Dibuja una capa aparte encima de todo: no le toca una sola regla al resto de la página.
(() => {
  const logo = document.querySelector("header .name");
  if (!logo) return;
  let n = 0, timer = null;
  const mm = px => (px / 96 * 25.4).toFixed(0) + "mm";
  function draw() {
    const box = document.getElementById("blueprint");
    if (!box) return;
    box.innerHTML = '<i>MODO PLANO — medidas reales, en milímetros a 96dpi (tocá para salir)</i>';
    document.querySelectorAll("header a, header button, .cta, .marca, h1, .name").forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const b = box.appendChild(document.createElement("b"));
      b.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      const s = b.appendChild(document.createElement("span"));
      s.textContent = `${mm(r.width)} × ${mm(r.height)}`;
    });
  }
  let before = null; // el tema de antes, para devolverlo al salir
  function on() {
    before = document.documentElement.dataset.theme || "ultravioleta";
    document.documentElement.dataset.theme = "plano";
    const box = document.body.appendChild(document.createElement("div"));
    box.id = "blueprint";
    box.style.pointerEvents = "auto";
    box.onclick = off;
    draw();
    addEventListener("scroll", draw, { passive: true });
    addEventListener("resize", draw);
  }
  function off() {
    document.documentElement.dataset.theme = before;
    document.getElementById("blueprint")?.remove();
    removeEventListener("scroll", draw);
    removeEventListener("resize", draw);
  }
  logo.addEventListener("click", e => {
    e.preventDefault(); // un clic normal sigue al link después de la espera, si no era parte de la racha
    n++;
    clearTimeout(timer);
    if (n >= 5) {
      n = 0;
      document.getElementById("blueprint") ? off() : on();
      return;
    }
    timer = setTimeout(() => { n = 0; location.href = logo.href; }, 450);
  });
})();

// easter egg: las dos piezas del logo, sueltas en el pie, se imantan al acercarlas.
// Cualquiera de las dos se puede arrastrar; lo que importa es qué tan juntas están.
(() => {
  const footer = document.querySelector("footer");
  if (!footer) return;
  const TOP = "M36 40H172A48 48 0 0 1 220 88L164 130.5L129 84.5L129.6 84H36Z";
  const BOT = "M220 216H84A48 48 0 0 1 36 168L92 125.5L127 171.5L126.4 172H220Z";
  const wrap = footer.appendChild(document.createElement("div"));
  wrap.id = "armz";
  wrap.innerHTML = `<svg class="pu" viewBox="30 30 196 196"><path d="${TOP}"/></svg><svg class="pd" viewBox="30 30 196 196"><path d="${BOT}"/></svg>`;
  const [up, down] = wrap.children;
  // posiciones sueltas, y la distancia relativa que tienen cuando el logo queda armado
  const pos = { up: { left: 0, top: 24 }, down: { left: 66, top: 6 } };
  // las dos piezas comparten el mismo recorte (viewBox), así que el logo se reconstruye
  // cuando quedan exactamente superpuestas: el objetivo es offset cero, no corrido.
  const TARGET_DX = 0, TARGET_DY = 0;
  const REACH = 70, SNAP = 42; // radio del imán y distancia a la que queda "armado" (cubre poner una pieza directamente sobre la otra)
  for (const el of [up, down]) { el.style.left = pos[el === up ? "up" : "down"].left + "px"; el.style.top = pos[el === up ? "up" : "down"].top + "px"; }
  let drag = null, done = false;
  const key = el => el === up ? "up" : "down";
  function place(el, x, y) { pos[key(el)] = { left: x, top: y }; el.style.left = x + "px"; el.style.top = y + "px"; }
  function delta() { return { dx: pos.up.left - pos.down.left, dy: pos.up.top - pos.down.top }; }
  function dist() { const { dx, dy } = delta(); return Math.hypot(dx - TARGET_DX, dy - TARGET_DY); }
  function start(el) { return e => {
    if (done) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    drag = { el, dx: e.clientX - wrap.getBoundingClientRect().left - pos[key(el)].left, dy: e.clientY - wrap.getBoundingClientRect().top - pos[key(el)].top };
  }; }
  up.addEventListener("pointerdown", start(up));
  down.addEventListener("pointerdown", start(down));
  addEventListener("pointermove", e => {
    if (!drag) return;
    const r = wrap.getBoundingClientRect();
    let x = e.clientX - r.left - drag.dx, y = e.clientY - r.top - drag.dy;
    place(drag.el, x, y); // posición real del dedo, para medir la distancia
    const d = dist();
    if (d < REACH) { // imán: cuanto más cerca, más tira la pieza hacia su lugar exacto
      const pull = 1 - d / REACH, draggingUp = drag.el === up;
      const idealX = draggingUp ? pos.down.left + TARGET_DX : pos.up.left - TARGET_DX;
      const idealY = draggingUp ? pos.down.top + TARGET_DY : pos.up.top - TARGET_DY;
      place(drag.el, x + (idealX - x) * pull * .5, y + (idealY - y) * pull * .5);
    }
    wrap.classList.toggle("pull", d < REACH);
  });
  addEventListener("pointerup", () => {
    if (!drag) return;
    const el = drag.el;
    drag = null;
    if (dist() < SNAP) {
      // encajó: lo que estaba suelto salta a su lugar exacto
      up.style.transition = down.style.transition = "left .25s var(--spring), top .25s var(--spring)";
      place(down, pos.up.left - TARGET_DX, pos.up.top - TARGET_DY);
      done = true;
      wrap.classList.remove("pull");
      wrap.classList.add("done");
      setTimeout(() => window.zEasterEgg?.(), 350);
    } else {
      el.style.transition = "left .3s var(--out), top .3s var(--out)";
      place(el, pos0[key(el)].left, pos0[key(el)].top);
      setTimeout(() => el.style.transition = "", 300);
      wrap.classList.remove("pull");
    }
  });
  const pos0 = { up: { ...pos.up }, down: { ...pos.down } };
})();

// los minijuegos que se abren al armar el logo del pie: uno al azar por vez.
// cada juego usa sus propias clases (nunca el tag solo) para que su CSS no se mezcle con el de otro.
(() => {
  const COLORS = ["#6d2cff", "#c8ff3d", "#ff6fae", "#5fe6ff"];
  const rand = (a, b) => a + Math.random() * (b - a);
  let dialog = null, lastGame = -1;

  // cada juego recibe (field, onScore) y devuelve una función de limpieza (para parar timers al cerrar o terminar)
  const GAMES = [
    {
      how: "Tocá cada triángulo antes de que llegue abajo.",
      run(field, onScore) {
        const spawn = setInterval(() => {
          const p = field.appendChild(document.createElement("i"));
          p.className = "zpiece ztri";
          p.style.left = rand(0, 78) + "%";
          p.style.background = COLORS[Math.random() * COLORS.length | 0];
          p.style.animationDuration = rand(1.8, 3.2) + "s";
          p.onpointerdown = e => { e.preventDefault(); onScore(); p.remove(); };
          p.addEventListener("animationend", () => p.remove());
        }, 480);
        return () => clearInterval(spawn);
      }
    },
    {
      how: "Arrastrá para mover la paleta y pegarle a la pelota.",
      run(field, onScore) {
        const W = field.clientWidth, H = field.clientHeight;
        const PW = 56, PH = 10, BS = 12;
        const paddle = field.appendChild(document.createElement("i")); paddle.className = "zpiece zpaddle";
        paddle.style.width = PW + "px"; paddle.style.height = PH + "px"; paddle.style.top = (H - 18) + "px";
        const ball = field.appendChild(document.createElement("i")); ball.className = "zpiece zball";
        ball.style.width = ball.style.height = BS + "px";
        let px = W / 2 - PW / 2, bx = W / 2 - BS / 2, by = 10, vx = rand(90, 150) * (Math.random() < .5 ? -1 : 1), vy = 130;
        function onMove(e) { px = Math.min(W - PW, Math.max(0, e.clientX - field.getBoundingClientRect().left - PW / 2)); }
        field.addEventListener("pointermove", onMove);
        let raf = null, last = performance.now();
        function step(now) {
          const dt = Math.min(.05, (now - last) / 1000); last = now;
          bx += vx * dt; by += vy * dt;
          if (bx <= 0) { bx = 0; vx = Math.abs(vx); } else if (bx >= W - BS) { bx = W - BS; vx = -Math.abs(vx); }
          if (by <= 0) { by = 0; vy = Math.abs(vy); }
          if (by + BS >= H - 18 && by + BS <= H - 18 + PH && bx + BS >= px && bx <= px + PW && vy > 0) {
            vy = -Math.abs(vy); vx += (bx + BS / 2 - (px + PW / 2)) * .6; onScore();
          } else if (by > H) { bx = W / 2 - BS / 2; by = 10; vx = rand(90, 150) * (Math.random() < .5 ? -1 : 1); vy = 130; }
          paddle.style.left = px + "px"; ball.style.left = bx + "px"; ball.style.top = by + "px";
          raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
        return () => { cancelAnimationFrame(raf); field.removeEventListener("pointermove", onMove); };
      }
    },
    {
      how: "Tocá las flechas para comer y crecer sin chocarte.",
      run(field, onScore) {
        const CELL = 18, COLS = 12, ROWS = 9;
        const offX = (field.clientWidth - COLS * CELL) / 2, offY = (field.clientHeight - ROWS * CELL) / 2;
        let snake, dir, nextDir, food;
        function reset() {
          snake = [{ x: 3, y: 4 }, { x: 2, y: 4 }, { x: 1, y: 4 }];
          dir = nextDir = { x: 1, y: 0 };
          placeFood();
        }
        function placeFood() {
          do { food = { x: Math.random() * COLS | 0, y: Math.random() * ROWS | 0 }; }
          while (snake.some(s => s.x === food.x && s.y === food.y));
        }
        reset();
        const dpad = field.appendChild(document.createElement("div")); dpad.className = "zdpad";
        dpad.innerHTML = `<b data-d="0,-1">▲</b><b data-d="-1,0">◀</b><b data-d="1,0">▶</b><b data-d="0,1">▼</b>`;
        dpad.querySelectorAll("b").forEach(b => b.onpointerdown = e => {
          e.preventDefault();
          const [x, y] = b.dataset.d.split(",").map(Number);
          if (x === -dir.x && y === -dir.y) return; // no girar 180° sobre sí misma
          nextDir = { x, y };
        });
        function draw() {
          field.querySelectorAll(".zseg,.zfood").forEach(n => n.remove());
          snake.forEach((s, i) => {
            const d = field.appendChild(document.createElement("i"));
            d.className = "zpiece zseg" + (i === 0 ? " zhead" : "");
            d.style.left = (offX + s.x * CELL) + "px"; d.style.top = (offY + s.y * CELL) + "px";
            d.style.width = d.style.height = (CELL - 2) + "px";
          });
          const f = field.appendChild(document.createElement("i"));
          f.className = "zpiece zfood";
          f.style.left = (offX + food.x * CELL) + "px"; f.style.top = (offY + food.y * CELL) + "px";
          f.style.width = f.style.height = (CELL - 2) + "px";
        }
        draw();
        const tick = setInterval(() => {
          dir = nextDir;
          const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
          if (snake.some(s => s.x === head.x && s.y === head.y)) { reset(); draw(); return; }
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) { onScore(); placeFood(); } else snake.pop();
          draw();
        }, 260);
        return () => { clearInterval(tick); dpad.remove(); };
      }
    }
  ];

  window.zEasterEgg = () => {
    if (dialog) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    dialog = document.body.appendChild(document.createElement("dialog"));
    dialog.id = "zgame";
    // el <dialog> queda por encima de la burbuja del cursor (top layer del navegador):
    // mientras está abierto, mostramos el cursor nativo para no perderlo de vista.
    document.documentElement.classList.remove("has-lava");
    if (calm) {
      dialog.innerHTML = `<p class="win">Armaste el logo. 🎉</p><p>Sin minijuego: tenés el movimiento reducido activado.</p><button class="cta" id="zclose">Cerrar</button>`;
      dialog.addEventListener("close", () => { document.documentElement.classList.add("has-lava"); dialog.remove(); dialog = null; });
      dialog.querySelector("#zclose").onclick = () => dialog.close();
      dialog.showModal();
      return;
    }
    // no repetir el mismo juego dos veces seguidas
    let i = Math.random() * GAMES.length | 0;
    if (GAMES.length > 1 && i === lastGame) i = (i + 1) % GAMES.length;
    lastGame = i;
    const game = GAMES[i];

    dialog.innerHTML = `<p class="win">Armaste el logo.</p>
       <p class="how">${game.how} Tenés 20 segundos.</p>
       <div id="zfield"><span id="zscore">0</span><span id="ztime">20</span>
         <div id="zstart"><button class="cta">Comenzar</button></div>
       </div>
       <button class="cta" id="zclose">Cerrar</button>`;
    const field = dialog.querySelector("#zfield");
    const scoreEl = dialog.querySelector("#zscore"), timeEl = dialog.querySelector("#ztime");
    let stop = null, timer = null, score = 0, left = 20;
    dialog.addEventListener("close", () => { stop?.(); clearInterval(timer); document.documentElement.classList.add("has-lava"); dialog.remove(); dialog = null; });
    dialog.querySelector("#zclose").onclick = () => dialog.close();
    dialog.showModal();

    function start() {
      dialog.querySelector("#zstart")?.remove();
      stop = game.run(field, () => { score++; scoreEl.textContent = score; });
      timer = setInterval(() => {
        left--; timeEl.textContent = left;
        if (left <= 0) {
          stop?.(); clearInterval(timer);
          field.querySelectorAll(".zpiece").forEach(n => n.remove());
          const best = Math.max(score, Number(localStorage.getItem("zBest") || 0));
          localStorage.setItem("zBest", best);
          field.innerHTML = `<p>Atrapaste ${score}. Tu mejor marca: ${best}.</p>`;
        }
      }, 1000);
    }
    dialog.querySelector("#zstart button").onclick = start;
  };
})();
