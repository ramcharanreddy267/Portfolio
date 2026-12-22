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
  const footer = document.querySelector("footer");
  let ink, glow, bright;
  let footerRow = Infinity;
  function refreshFooter() {
    if (!footer || !cells.length) return;
    // Only recolour rows crossing the edge of the navy footer.
    const top = footer.getBoundingClientRect().top * scale;
    const row = Math.max(0, Math.round(top / pitch));
    const start = Math.min(row, footerRow);
    const end = Math.max(row, footerRow);
    footerRow = row;
    if (start === end || ink === bright) return;
    const columns = Math.ceil(canvas.width / pitch);
    for (let i = start * columns; i < Math.min(cells.length, end * columns); i++) {
      const cell = cells[i];
      paint(cell, cell.opacity, cell.lit);
    }
  }
  function palette() {
    const style = getComputedStyle(document.documentElement);
    ink = style.getPropertyValue("--grid-ink").trim();
    bright = style.getPropertyValue("--grid-bright").trim();
    glow = style.getPropertyValue("--grid-glow").trim();
    for (const cell of cells) paint(cell, cell.opacity, cell.lit);
  }
  const randomIndex = (n) => Math.floor(Math.random() * n);

  function paint(cell, opacity = 1, light = 0) {
    const { x, y } = cell;
    ctx.clearRect(x, y, pitch, pitch);
    const navy = y >= footerRow * pitch;
    ctx.fillStyle = navy ? (light ? "#8affb0" : bright) : light ? glow : ink;
    cell.opacity = opacity;
    const strength = !navy && ink !== bright ? cell.ink + 0.07 : cell.ink;
    ctx.globalAlpha = (strength + light * 0.38) * opacity;
    ctx.fillText(symbols[cell.index], x + pitch / 2, y + pitch / 2);
    cell.lit = light;
  }

  // Sticky surfaces must hide content scrolling underneath them. Reuse the
  // canvas before layout to make a small, tintable mask for those surfaces.
  function makeMask(step, size) {
    canvas.width = step * symbols.length * 2;
    canvas.height = step * 2;
    ctx.font = size * 2 + "px Currency";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < symbols.length; i++) {
      ctx.fillText(symbols[i], (2 * i + 1) * step, step);
    }
    const w = step * 10,
      h = step * 5;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs><image id="strip" width="${step * symbols.length}" height="${step}" href="${canvas.toDataURL()}"/></defs>`;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        let index = randomIndex(symbols.length);
        const positions = [-index * step];
        for (let n = 0; n < 7; n++) {
          index = (index + 1 + randomIndex(symbols.length - 1)) % symbols.length;
          positions.push(-index * step);
        }
        svg += `<svg x="${x}" y="${y}" width="${step}" height="${step}"><use href="#strip" x="${positions[0]}">`;
        if (!reduced.matches) {
          const duration = Math.round(interval());
          const begin = -randomIndex(duration);
          svg += `<animate attributeName="x" calcMode="discrete" values="${positions.join(";")}" begin="${begin}ms" dur="${duration * positions.length}ms" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.06;0.94;1" begin="${begin}ms" dur="${duration}ms" repeatCount="indefinite"/>`;
        }
        svg += "</use></svg>";
      }
    }
    const url = "data:image/svg+xml," + encodeURIComponent(svg + "</svg>");
    document.documentElement.style.setProperty("--currency-mask", 'url("' + url + '")');
  }

  let maskKey;
  function layout() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const phone = width <= 740 || (matchMedia("(pointer:coarse)").matches && height < 600);
    scale = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    const key = phone + ":" + reduced.matches;
    if (maskKey !== key) {
      makeMask(phone ? 23 : 18, phone ? 10 : 11);
      maskKey = key;
    } else if (canvas.width === w && canvas.height === h && cells.length) return;
    canvas.width = w;
    canvas.height = h;
    // Whole device pixels prevent clears from leaving faint glyph fragments.
    pitch = Math.round((phone ? 23 : 18) * scale);
    ctx.font = Math.round((phone ? 10 : 11) * scale) + "px Currency";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const now = performance.now();
    cells = [];
    footerRow = Infinity;
    for (let y = 0; y < h; y += pitch) {
      for (let x = 0; x < w; x += pitch) {
        const cell = {
          x,
          y,
          index: randomIndex(symbols.length),
          ink: 0.32 + Math.random() * 0.09,
          due: now + interval() - fade / 2,
          switched: false,
        };
        cells.push(cell);
        paint(cell);
      }
    }
    refreshFooter();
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
  if (footer) {
    window.addEventListener("scroll", refreshFooter, { passive: true });
    new ResizeObserver(refreshFooter).observe(document.body);
  }
  reduced.addEventListener("change", () => {
    layout();
    syncMotion();
  });
  syncMotion();
})();
