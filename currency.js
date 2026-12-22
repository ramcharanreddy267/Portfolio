// One decorative layer shared by the homepage and case studies.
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
    // Keep the page readable if the font fails to arrive.
    return;
  }
  document.body.prepend(canvas);

  let cells = [],
    pitch,
    scale,
    frame,
    lastPaint = 0;
  let pointer = null;
  const fade = 240;
  const interval = () => 1000 + Math.random() * 2000;
  let ink, glow;
  function palette() {
    const style = getComputedStyle(document.documentElement);
    ink = style.getPropertyValue("--grid-ink").trim();
    glow = style.getPropertyValue("--grid-glow").trim();
    for (const cell of cells) paint(cell, 1, cell.lit);
  }
  const randomIndex = (n) => Math.floor(Math.random() * n);

  function paint(cell, opacity = 1, light = 0) {
    const { x, y } = cell;
    ctx.clearRect(x, y, pitch, pitch);
    ctx.fillStyle = light ? glow : ink;
    ctx.globalAlpha = (cell.ink + light * 0.56) * opacity;
    ctx.fillText(symbols[cell.index], x + pitch / 2, y + pitch / 2);
    cell.lit = light;
  }

  function layout() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const phone = width <= 740 || (matchMedia("(pointer:coarse)").matches && height < 600);
    scale = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    if (canvas.width === w && canvas.height === h && cells.length) return;
    canvas.width = w;
    canvas.height = h;
    // Whole device pixels prevent clears from leaving faint glyph fragments.
    pitch = Math.round((phone ? 23 : 18) * scale);
    ctx.font = Math.round((phone ? 10 : 11) * scale) + "px Currency";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const now = performance.now();
    cells = [];
    for (let y = 0; y < h; y += pitch) {
      for (let x = 0; x < w; x += pitch) {
        const cell = {
          x,
          y,
          index: randomIndex(symbols.length),
          ink: 0.145 + Math.random() * 0.06,
          due: now + interval() - fade / 2,
          switched: false,
        };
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
    for (const cell of cells) {
      let light = 0;
      if (pointer) {
        const dx = cell.x + pitch / 2 - pointer.x;
        const dy = cell.y + pitch / 2 - pointer.y;
        const distance = (dx * dx + dy * dy) / pointer.radiusSquared;
        if (distance < 1) light = (1 - distance) ** 2 * intensity;
      }
      const elapsed = now - cell.due;
      if (elapsed < 0 && cell.lit === light) continue;
      let opacity = 1;
      if (elapsed >= 0) {
        // Switch exactly once at the midpoint, choosing any other symbol.
        if (elapsed >= fade / 2 && !cell.switched) {
          cell.index = (cell.index + 1 + randomIndex(symbols.length - 1)) % symbols.length;
          cell.switched = true;
        }
        if (elapsed < fade) {
          opacity = Math.abs((2 * elapsed) / fade - 1);
        } else {
          cell.switched = false;
          // Measure between fade starts so the fade itself adds no delay.
          cell.due = Math.max(cell.due + interval(), now + fade);
        }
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
      return;
    }
    // Avoid a burst of simultaneous updates when returning to a hidden tab.
    const now = performance.now();
    for (const cell of cells) {
      if (cell.due <= now) {
        cell.due = now + interval() - fade / 2;
        cell.switched = false;
        paint(cell);
      }
    }
    frame = requestAnimationFrame(animate);
  }
  palette();
  window.addEventListener("themechange", palette);
  layout();
  new ResizeObserver(layout).observe(canvas);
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
