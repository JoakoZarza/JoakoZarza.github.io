// lo que comparten todas las páginas: tema, menú y vistas previas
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
    // en el celular el menú se desliza: la página actual queda a la vista
    here.parentElement.scrollLeft = here.offsetLeft - (here.parentElement.clientWidth - here.offsetWidth) / 2;
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const seen = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  }), { threshold: .35 });
  document.querySelectorAll("video[data-auto]").forEach(v => seen.observe(v));
})();
