// Liquid glass: refracción en los bordes y aberración cromática.
// Solo Chrome, Edge y Android aceptan un filtro SVG en backdrop-filter.
// En iPhone y Firefox queda el vidrio de styles.css (.liquid), con el borde de color.
(() => {
  if (!navigator.userAgentData?.brands.some(b => b.brand === "Chromium")) {
    // iPhone (todo navegador ahí corre sobre WebKit) y Firefox no aceptan el filtro SVG:
    // marcamos el html para reforzar el vidrio de respaldo en vez de dejarlo plano
    document.documentElement.classList.add("no-liquid-filter");
    return;
  }
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.setAttribute("aria-hidden", "true");
  document.body.appendChild(svg);

  // Mapa de desplazamiento: rojo = eje x, verde = eje y, 128 = sin mover.
  // Solo se curva una franja cerca del borde, como en un lente.
  function map(w, h, radius, edge) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    const r = Math.min(radius, h / 2, w / 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const cx = Math.max(r, Math.min(w - r, x + .5));
        const cy = Math.max(r, Math.min(h - r, y + .5));
        const dx = x + .5 - cx, dy = y + .5 - cy;
        const len = Math.hypot(dx, dy);
        const k = len ? Math.max(0, 1 - Math.max(0, r - len) / edge) ** 2 : 0;
        const i = (y * w + x) * 4;
        img.data[i] = 128 - (len ? dx / len : 0) * k * 127;
        img.data[i + 1] = 128 - (len ? dy / len : 0) * k * 127;
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  };

  document.querySelectorAll(".liquid").forEach((target, n) => {
    const filter = el("filter", { id: `liquid-${n}`, x: 0, y: 0, width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, svg);
    new ResizeObserver(() => {
      const w = target.offsetWidth, h = target.offsetHeight;
      if (!w || !h) return;
      filter.replaceChildren();
      el("feImage", { href: map(w, h, h / 2, h * .45), x: 0, y: 0, width: w, height: h, result: "map" }, filter);
      // cada color se desplaza distinto: eso produce la aberración cromática
      [["r", 30, "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
       ["g", 26, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
       ["b", 22, "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"]].forEach(([name, scale, matrix]) => {
        el("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale, xChannelSelector: "R", yChannelSelector: "G", result: `d${name}` }, filter);
        el("feColorMatrix", { in: `d${name}`, type: "matrix", values: matrix, result: name }, filter);
      });
      el("feBlend", { in: "r", in2: "g", mode: "screen", result: "rg" }, filter);
      el("feBlend", { in: "rg", in2: "b", mode: "screen" }, filter);
      target.style.backdropFilter = `url(#liquid-${n}) blur(2px) saturate(1.7)`;
    }).observe(target);
  });
})();
