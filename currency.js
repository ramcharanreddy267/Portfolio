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

  const fade = 480;
  const random = (n) => Math.floor(Math.random() * n);
  const interval = () => 1400 + random(1600);
  const bands = [...document.querySelectorAll(".home main > section, .case main > .wrap > *, footer")];
  let cells = [],
    lastLayout,
    pitch,
    scale;
  let ink,
    glow,
    boost,
    pointer,
    frame,
    lastPaint = 0;
  const lit = new Set();

  function paint(cell, opacity = 1, light = 0) {
    const { x, y } = cell;
    ctx.clearRect(x, y, pitch, pitch);
    ctx.fillStyle = light ? glow : ink;
    const strength = cell.ink + boost;
    ctx.globalAlpha = (strength + light * 0.24) * opacity;
    ctx.fillText(symbols[cell.index], x + pitch / 2, y + pitch / 2);
    if (light) lit.add(cell);
    else if (cell.light) lit.delete(cell);
    cell.light = light;
  }

  function palette() {
    const style = getComputedStyle(document.documentElement);
    boost = document.documentElement.dataset.theme === "light" ? 0.045 : 0;
    ink = style.getPropertyValue("--grid-ink").trim();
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
    const step = phone ? 24 : 22;
    const size = Math.max(1, Math.floor(step * limit));
    scale = size / step;
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    // Place glyphs only in the padding where two bands meet. Leave the
    // reading area, the skyline and both outer margins completely clear.
    const origin = canvas.getBoundingClientRect().top;
    const edges = bands
      .filter((b) => b.offsetHeight)
      .map((b) => Math.round(b.getBoundingClientRect().top - origin));
    const margin = Math.ceil(document.querySelector("header .wrap")?.getBoundingClientRect().left || 16);
    const signature = [w, h, size, step, margin, ...edges].join("/");
    if (lastLayout === signature) return;
    lastLayout = signature;
    canvas.width = w;
    canvas.height = h;
    pitch = size;
    ctx.font = Math.round((phone ? 10 : 11) * scale) + "px Currency";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const now = performance.now();
    const previous = cells;
    const count = Math.floor((width - 2 * margin) / step);
    const start = Math.round((w - count * pitch) / 2);
    cells = [];
    lit.clear();
    for (const edge of edges) {
      const center = Math.round(edge * scale);
      const rows = phone ? [0] : [-0.5, 0.5];
      for (const row of rows) {
        const y = center + Math.round((row - 0.5) * pitch);
        for (let column = 0; column < count; column++) {
          const cell = previous[cells.length] || {
            index: random(symbols.length),
            ink: 0.19 + Math.random() * 0.13,
            due: now + interval() - fade / 2,
            switched: false,
          };
          cell.x = start + column * pitch;
          cell.y = y;
          cells.push(cell);
          paint(cell);
        }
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
    for (const cell of lit) {
      if (cell.y < top - pitch || cell.y > top + innerHeight * scale) paint(cell);
    }
    for (const cell of cells) {
      if (cell.y < top - pitch || cell.y > top + innerHeight * scale) continue;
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
  for (const band of bands) observer.observe(band);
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
