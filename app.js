const $ = id => document.getElementById(id);
const body = document.body, screenEl = $("screen"), player = $("player"), viewer = $("viewer"), dock = $("dock");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const quiet = p => p?.catch(() => {});
let current = -1;

/* ---------- tema ---------- */
function setTheme(name) {
  document.documentElement.dataset.theme = name;
  try { localStorage.setItem("tema", name); } catch {}
}
$("theme").onclick = () => setTheme(document.documentElement.dataset.theme === "claro" ? "ultravioleta" : "claro");

/* ---------- galería ---------- */
const tiles = VIDEOS.map((v, i) => {
  const b = document.createElement("button");
  b.className = "tile" + (v.wide ? " wide" : "") + (i === 0 ? " hero" : "");
  b.dataset.id = v.id;
  b.innerHTML = `<video muted loop playsinline preload="none" poster="media/${v.id}.jpg" src="media/${v.id}-preview.mp4" aria-hidden="true"></video><span></span>`;
  b.querySelector("span").textContent = v.title;
  b.onclick = () => openVideo(v.id, b);
  $("grid").appendChild(b);
  return b;
});

function showTab(tab) {
  const buttons = [...$("tabs").querySelectorAll("button")];
  buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  $("pill").style.transform = `translateX(${buttons.findIndex(b => b.dataset.tab === tab) * 100}%)`;
  const count = VIDEOS.filter(v => v.tab === tab).length;
  VIDEOS.forEach((v, i) => {
    const on = v.tab === tab;
    tiles[i].hidden = !on;
    tiles[i].classList.toggle("solo", on && count === 1);
    if (on && !calm) tiles[i].animate([{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(.2,1.25,.3,1)" });
  });
  playPreviews();
}
$("tabs").onclick = e => e.target.dataset.tab && showTab(e.target.dataset.tab);

// las vistas previas solo corren cuando el celular está a la vista y en la galería
let heroVisible = false;
function playPreviews() {
  tiles.forEach(t => {
    const video = t.querySelector("video");
    if (heroVisible && !calm && current < 0 && !t.hidden) quiet(video.play());
    else video.pause();
  });
}
new IntersectionObserver(([e]) => {
  heroVisible = e.isIntersecting;
  playPreviews();
  if (current >= 0) heroVisible ? quiet(player.play()) : player.pause();
}, { threshold: .25 }).observe(document.querySelector(".stage"));

/* ---------- visor ---------- */
function load(index) {
  current = (index + VIDEOS.length) % VIDEOS.length;
  const v = VIDEOS[current];
  $("title").textContent = v.title;
  $("desc").textContent = v.desc;
  $("fail").hidden = true;
  $("strip").style.backgroundImage = `url(media/${v.id}-tira.jpg)`;
  $("head").style.left = "0%";
  $("seek").value = 0;
  body.classList.toggle("land", v.wide);
  player.poster = `media/${v.id}.jpg`;
  player.src = `media/${v.id}.mp4`;
  // si el navegador no deja arrancar con sonido, arranca silenciado
  player.play().catch(err => {
    if (err.name !== "NotAllowedError") return;
    setMuted(true);
    quiet(player.play());
  });
}

function openVideo(id, tile) {
  if (tile) {
    const y = tile.offsetTop - tile.closest(".gscroll").scrollTop + tile.offsetHeight / 2;
    viewer.style.transformOrigin = `${tile.offsetLeft + tile.offsetWidth / 2}px ${y}px`;
  }
  screenEl.classList.add("viewing");
  body.classList.add("playing");
  viewer.inert = dock.inert = false;
  $("gallery").inert = true;
  load(VIDEOS.findIndex(v => v.id === id));
  playPreviews();
  showArrow(2000);
  $("back").focus({ preventScroll: true });
  // un paso en el historial: así "atrás" vuelve a la galería en vez de salir de la web
  if (!history.state?.video) history.pushState({ video: true }, "");
}

// cerrar desde la web también consume ese paso del historial
function dismiss() {
  if (current < 0) return;
  closeVideo();
  if (history.state?.video) history.back();
}
addEventListener("popstate", closeVideo);

function closeVideo() {
  if (current < 0) return;
  const tile = tiles[current];
  hideArrow();
  current = -1;
  player.pause();
  player.removeAttribute("src");
  player.load();
  screenEl.classList.remove("viewing");
  body.classList.remove("playing", "land");
  viewer.inert = dock.inert = true;
  $("gallery").inert = false;
  $("title").textContent = "Tocá un video";
  $("desc").textContent = "Los horizontales hacen girar el celular.";
  showTab(tile.hidden ? VIDEOS.find((v, i) => tiles[i] === tile).tab : $("tabs").querySelector("[aria-pressed=true]").dataset.tab);
  tile.focus({ preventScroll: true });
}

function step(delta) {
  if (current < 0) return;
  load(current + delta);
  if (!calm) $("media").animate([{ opacity: 0 }, { opacity: 1 }], 300);
}

function setMuted(muted) {
  player.muted = muted;
  $("sound").setAttribute("aria-pressed", muted);
  $("sound").setAttribute("aria-label", muted ? "Activar sonido" : "Silenciar");
}

$("back").onclick = dismiss;

// flecha sobre el video: se ve 2 segundos, vuelve con el cursor y se va apenas sale
const arrow = $("goback");
let arrowTimer;
function showArrow(ms) {
  clearTimeout(arrowTimer);
  arrow.classList.remove("now");
  arrow.classList.add("show");
  if (ms) arrowTimer = setTimeout(() => arrow.classList.remove("show"), ms);
}
function hideArrow() {
  clearTimeout(arrowTimer);
  arrow.classList.add("now");
  arrow.classList.remove("show");
}
viewer.onpointermove = e => { if (e.pointerType === "mouse") showArrow(); };
viewer.onpointerleave = e => { if (e.pointerType === "mouse") hideArrow(); };
arrow.onpointerdown = arrow.onpointerup = e => e.stopPropagation();
arrow.onclick = dismiss;
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("sound").onclick = () => setMuted(!player.muted);
player.onerror = () => { if (current >= 0) $("fail").hidden = false; };
$("seek").oninput = e => {
  $("head").style.left = e.target.value / 10 + "%";
  if (player.duration) player.currentTime = e.target.value / 1000 * player.duration;
};
addEventListener("keydown", e => {
  if (current < 0 || e.target.matches("input")) return;
  if (e.key === "Escape") dismiss();
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});
let startX = null;
viewer.onpointerdown = e => {
  startX = e.clientX;
  if (e.pointerType !== "mouse") showArrow(2000);
};
viewer.onpointerup = e => {
  if (startX !== null && Math.abs(e.clientX - startX) > 45) step(e.clientX < startX ? 1 : -1);
  else if (startX !== null) player.paused ? quiet(player.play()) : player.pause();
  startX = null;
};
viewer.onpointercancel = () => { startX = null; };

// línea de tiempo y luz de fondo
const amb = $("amb").getContext("2d");
(function frame() {
  if (current >= 0 && player.readyState > 1) {
    amb.drawImage(player, 0, 0, 32, 32);
    const p = player.currentTime / player.duration;
    $("head").style.left = p * 100 + "%";
    $("seek").value = p * 1000;
  }
  requestAnimationFrame(frame);
})();

// el celular sigue apenas al mouse
if (!calm && matchMedia("(pointer: fine)").matches) {
  const hero = $("trabajos");
  hero.onpointermove = e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    $("tilt").style.transform = `rotateY(${x * 12}deg) rotateX(${-y * 8}deg)`;
  };
  hero.onpointerleave = () => { $("tilt").style.transform = ""; };
}

showTab("clientes");

/* ---------- antes y después ---------- */
const before = $("before"), after = $("after");
$("cut").oninput = e => $("compare").style.setProperty("--cut", e.target.value + "%");
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !calm) { quiet(before.play()); quiet(after.play()); }
  else { before.pause(); after.pause(); }
}, { threshold: .35 }).observe($("compare"));
after.ontimeupdate = () => {
  if (Math.abs(before.currentTime - after.currentTime) > .1) before.currentTime = after.currentTime;
};
// con "reducir movimiento" se reproduce solo si la persona lo toca
if (calm) $("cut").onclick = () => { [before, after].forEach(v => v.paused ? quiet(v.play()) : v.pause()); };

/* ---------- viral ---------- */
$("watch").onclick = () => {
  $("trabajos").scrollIntoView();
  showTab("virales");
  openVideo("jamon");
};
