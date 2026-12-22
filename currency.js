// A single, page-sized canvas. Cell positions are in document coordinates.
(async () => {
  const symbols = "₹$€£¥₩₽₺₫฿";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "currency-grid";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  try {
    await document.fonts.load("11px Currency", symbols);
  } catch {
    return;
  }
  document.body.prepend(canvas);
  const footer = document.querySelector("footer");
  const fade = 240;
  const random = (n) => Math.floor(Math.random() * n);
  const interval = () => 1000 + random(2000);
  let cells = [],
    columns,
    pitch,
    scale,
    footerY;
  let ink,
    bright,
    glow,
    pointer,
    frame,
    lastPaint = 0;
  const lit = new Set();

  function paint(cell, opacity = 1, light = 0) {
    const { x, y } = cell;
    const navy = y + pitch / 2 >= footerY;
    ctx.clearRect(x, y, pitch, pitch);
    ctx.fillStyle = navy ? (light ? "#8affb0" : bright) : light ? glow : ink;
    const strength = !navy && ink !== bright ? cell.ink + 0.07 : cell.ink;
    ctx.globalAlpha = (strength + light * 0.38) * opacity;
    ctx.fillText(symbols[cell.index], x + pitch / 2, y + pitch / 2);
    if (light) lit.add(cell);
    else if (cell.light) lit.delete(cell);
    cell.light = light;
  }

  function palette() {
    const style = getComputedStyle(document.documentElement);
    ink = style.getPropertyValue("--grid-ink").trim();
    bright = style.getPropertyValue("--grid-bright").trim();
    glow = style.getPropertyValue("--grid-glow").trim();
    for (const cell of cells) paint(cell);
  }

  function layout() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const phone = width <= 740 || (matchMedia("(pointer:coarse)").matches && innerHeight < 600);
    // Limit bitmap memory on long case studies and high-density screens.
    const limit = Math.min(
      devicePixelRatio || 1,
      2,
      8192 / Math.max(width, height),
      Math.sqrt(10000000 / (width * height)),
    );
    // Snap the bitmap resolution, keeping the CSS grid spacing constant.
    // A change in report height should not move glyphs at the top of the page.
    const step = phone ? 23 : 18;
    const size = Math.max(1, Math.floor(step * limit));
    scale = size / step;
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    const edge = footer ? footer.offsetTop * scale : Infinity;
    if (w === canvas.width && h === canvas.height && edge === footerY && size === pitch) return;
    canvas.width = w;
    canvas.height = h;
    pitch = size;
    footerY = edge;
    ctx.font = Math.round((phone ? 10 : 11) * scale) + "px Currency";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const now = performance.now();
    const previous = cells;
    const oldColumns = columns;
    columns = Math.ceil(w / pitch);
    cells = [];
    lit.clear();
    for (let y = 0; y < h; y += pitch) {
      for (let x = 0; x < w; x += pitch) {
        // Preserve the grid when a worksheet, transcript or card layout changes height.
        const cell = (columns === oldColumns && previous[cells.length]) || {
          index: random(symbols.length),
          ink: 0.32 + Math.random() * 0.09,
          due: now + interval() - fade / 2,
          switched: false,
        };
        cell.x = x;
        cell.y = y;
        cells.push(cell);
        paint(cell);
      }
    }
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - lastPaint < 32) return;
    lastPaint = now;
    if (pointer && now >= pointer.until) pointer = null;
    const intensity = pointer ? Math.min(1, (pointer.until - now) / 520) : 0;
    const top = scrollY * scale;
    // Animate just the visible rows and a small buffer. Stale rows rejoin
    // on independent timers so a quick scroll never triggers a mass flip.
    const first = Math.max(0, Math.floor(top / pitch) - 2) * columns;
    const last = Math.min(cells.length, (Math.ceil((top + innerHeight * scale) / pitch) + 2) * columns);
    for (const cell of lit) {
      if (cell.y < top - pitch || cell.y > top + innerHeight * scale) paint(cell);
    }
    for (let i = first; i < last; i++) {
      const cell = cells[i];
      let light = 0;
      if (pointer) {
        const dx = cell.x + pitch / 2 - pointer.x;
        const dy = cell.y + pitch / 2 - pointer.y - top;
        const distance = (dx * dx + dy * dy) / pointer.radiusSquared;
        if (distance < 1) light = (1 - distance) ** 2 * intensity;
      }
      const elapsed = now - cell.due;
      if (elapsed < 0 && cell.light === light) continue;
      let opacity = 1;
      if (elapsed >= fade) {
        cell.switched = false;
        cell.due = (elapsed > fade + 100 ? now : cell.due) + interval();
      } else if (elapsed >= 0) {
        if (elapsed >= fade / 2 && !cell.switched) {
          cell.index = (cell.index + 1 + random(symbols.length - 1)) % symbols.length;
          cell.switched = true;
        }
        opacity = Math.abs((2 * elapsed) / fade - 1);
      }
      paint(cell, opacity, light);
    }
  }

  function illuminate(e) {
    if (reduced.matches || (e.type === "pointermove" && e.pointerType !== "mouse")) return;
    const tap = e.pointerType !== "mouse";
    pointer = {
      x: e.clientX * scale,
      y: e.clientY * scale,
      radiusSquared: ((tap ? 94 : 116) * scale) ** 2,
      until: tap ? performance.now() + 750 : Infinity,
    };
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    pointer = null;
    if (document.hidden) return;
    if (reduced.matches) {
      for (const cell of cells) paint(cell);
    } else {
      frame = requestAnimationFrame(animate);
    }
  }
  palette();
  layout();
  const observer = new ResizeObserver(layout);
  observer.observe(canvas);
  if (footer) observer.observe(footer);
  window.addEventListener("themechange", palette);
  window.addEventListener("resize", layout, { passive: true });
  window.addEventListener("pointermove", illuminate, { passive: true });
  window.addEventListener("pointerdown", illuminate, { passive: true });
  document.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") pointer = null;
  });
  window.addEventListener("blur", () => (pointer = null));
  document.addEventListener("visibilitychange", syncMotion);
  reduced.addEventListener("change", syncMotion);
  syncMotion();
})();
