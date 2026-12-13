// pinta las tarjetas de una sección a partir de projects.js
function renderProjects(section, container) {
  const add = (parent, tag, text, cls) => {
    const node = parent.appendChild(document.createElement(tag));
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  PROJECTS.filter(p => p.section === section).forEach(p => {
    const card = add(container, "article", "", "card");
    card.id = p.id;
    if (p.shots.length) {
      const shots = add(card, "div", "", "shots" + (p.tall ? " tall" : ""));
      // el título queda de fondo: si una captura no carga, la tarjeta no queda vacía
      shots.dataset.title = p.title;
      shots.tabIndex = 0;
      p.shots.forEach((src, i) => {
        const img = add(shots, "img");
        img.alt = `${p.title}, captura ${i + 1}`;
        img.loading = "lazy";
        img.onerror = () => img.remove();
        img.src = src;
      });
    }
    const text = add(card, "div", "", "body");
    add(text, "h2", p.title);
    [["El problema", p.problem], ["Lo que hice", p.did], ["Lo que quedó", p.result]].forEach(([name, value]) => {
      add(text, "h3", name);
      add(text, "p", value);
    });
    if (p.link) {
      const link = add(text, "a", p.cta || "Probar", "ghost");
      link.href = p.link;
      link.target = "_blank";
      link.rel = "noopener";
    }
  });
  // las tarjetas nacen después de cargar: el salto a #id hay que repetirlo
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
document.querySelectorAll(".cards").forEach(c => renderProjects(c.dataset.section, c));
