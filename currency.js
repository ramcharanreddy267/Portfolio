// Only create currency glyphs inside the active mouse or touch spotlight.
(async () => {
  const symbols = "₹$€£¥₩₽₺₫฿";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  try {
    await document.fonts.load("11px Currency", symbols);
  } catch {
    return;
  }

  const fade = 160;
  const random = (n) => Math.floor(Math.random() * n);
  const interval = () => 500 + random(501);
  const bands = [...document.querySelectorAll(".home main > section, .case main > .wrap > *, footer")];
  let grid, pointer, frame, lastPointer, lastScroll, lastPaint = 0;
  const touchRadius = 140;
  const lift = 44;
  const fadeOut = 520;
  const rippleTime = 640;

  // Brighten and enlarge successive rings without moving glyphs into content.
  function touchLight(distance, wave) {
    const d = Math.sqrt(distance);
    const edge = Math.min(1, (1 - d) * 2.8);
    const crest = Math.max(0, 1 - Math.abs(d - wave) * 5);
    const fill = d > wave ? 0.22 : 0.92;
    return edge * (fill + (1.32 - fill) * crest);
  }

  function layout() {
    const width = document.body.clientWidth;
    const phone = width <= 740 || (matchMedia("(pointer:coarse)").matches && innerHeight < 600);
    const step = phone ? 24 : 22;
    const margin = Math.ceil(header?.querySelector(".wrap")?.getBoundingClientRect().left || 16);
    const count = Math.floor((width - 2 * margin) / step);
    grid = { step, phone, first: (width - (count - 1) * step) / 2 };
  }

  const header = document.querySelector("header");
  const surfaces = header ? [header, ...bands] : bands;
  const layers = new Map();
  const range = document.createRange();

  // The skyline is opaque, even in the blank sky. Sample the unfiltered
  // artwork once per size so the same ink mask works in either theme.
  const sky = document.querySelector(".hero .sky");
  let image, mask, unreadable;
  function skyMask(rect) {
    if (unreadable) return;
    if (!image) {
      const url = getComputedStyle(sky).backgroundImage.match(/^url\("(.+)"\)$/);
      if (!url) return;
      image = new Image();
      image.src = url[1];
    }
    if (!image.complete || !image.naturalWidth) return;
    const { width, height } = rect;
    if (mask?.width === width && mask.height === height) return mask;
    const style = getComputedStyle(sky);
    const ratio = image.naturalWidth / image.naturalHeight;
    const w = style.backgroundSize === "contain" ? Math.min(width, height * ratio) : width;
    const h = w / ratio;
    const left = (width - w) * parseFloat(style.backgroundPositionX) / 100;
    const top = (height - h) * parseFloat(style.backgroundPositionY) / 100;

    // Match the CSS crop, including short windows. A two-pixel sample
    // retains the fine cloud strokes while keeping the lookup small.
    const buffer = document.createElement("canvas");
    const cols = Math.ceil(width / 2);
    const rows = Math.ceil(height / 2);
    if (!cols || !rows) return;
    buffer.width = cols;
    buffer.height = rows;
    const pen = buffer.getContext("2d");
    if (!pen) return;
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, left / 2, top / 2, w / 2, h / 2);
    let rgba;
    try {
      rgba = pen.getImageData(0, 0, cols, rows).data;
    } catch {
      // When pixel access is blocked, keep the original safe exclusion.
      unreadable = true;
      return;
    }
    const ink = new Uint8Array(cols * rows);
    for (let i = 0; i < ink.length; i++) {
      const p = 4 * i;
      // Ignore near-white compression noise on the paper.
      ink[i] = rgba[p + 3] && rgba[p] + 2 * rgba[p + 1] + rgba[p + 2] < 4 * 246;
    }
    mask = { width, height, cols, rows, ink, distances: new Map() };
    return mask;
  }

  function inkDistance(x, y, art) {
    const { rect, cols, rows, ink, distances } = art;
    const u = Math.floor((x - rect.left) / 2);
    const v = Math.floor((y - rect.top) / 2);
    // Cache the nearest stroke for each grid location, including points
    // just outside the artwork. Scroll and pointer moves reuse these.
    const radius = 18;
    if (u < -radius || v < -radius || u >= cols + radius || v >= rows + radius) return Infinity;
    const key = v * (cols + 2 * radius) + u;
    if (distances.has(key)) return distances.get(key);
    let d2 = radius ** 2;
    for (let j = Math.max(0, v - radius); j <= Math.min(rows - 1, v + radius); j++) {
      for (let i = Math.max(0, u - radius); i <= Math.min(cols - 1, u + radius); i++) {
        if (ink[j * cols + i]) d2 = Math.min(d2, (i - u) ** 2 + (j - v) ** 2);
      }
    }
    const distance = 2 * Math.sqrt(d2);
    distances.set(key, distance);
    return distance;
  }

  function exclusions(band) {
    const boxes = [];
    let artwork;
    // Measure lines of text, not the entire width of their containing block.
    // Full-bleed illustrations, charts, controls and reports stay protected.
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.data.trim()) {
          range.selectNodeContents(node);
          boxes.push(...range.getClientRects());
        }
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.matches(".currency-spot, [hidden]")) {
        if (node === sky && pointer.mouse) {
          const rect = sky.getBoundingClientRect();
          artwork = skyMask(rect);
          if (artwork) {
            artwork.rect = rect;
            return;
          }
        }
        if (
          node.matches(
            "a, button, select, input, svg, img, .sky, .plate, .trend, .comparison, .results, .ranges, .scrollbox, .reader, dialog, ol, ul, .formula, nav.open",
          )
        ) {
          boxes.push(...node.getClientRects());
        } else {
          for (const child of node.childNodes) visit(child);
        }
      }
    }
    for (const child of band.childNodes) visit(child);
    return { boxes, artwork };
  }

  function clearance(x, y, { boxes, artwork }) {
    const padding = pointer.phone ? 14 : 12;
    const feather = pointer.phone ? 10 : 24;
    let nearest = padding + feather;
    for (const r of boxes) {
      const dx = Math.max(r.left - x, x - r.right, 0);
      const dy = Math.max(r.top - y, y - r.bottom, 0);
      if (dx >= nearest || dy >= nearest) continue;
      nearest = Math.min(nearest, Math.hypot(dx, dy));
      if (nearest <= padding) return 0;
    }
    if (artwork) nearest = Math.min(nearest, inkDistance(x, y, artwork));
    return Math.max(0, (nearest - padding) / feather);
  }

  function spotlight(now, intensity, wave) {
    const active = new Map();
    if (pointer && grid && !document.querySelector("dialog[open]")) {
      const { x, y, radius } = pointer;
      const { step, first } = grid;
      const bar = (header?.querySelector("nav.open") || header)?.getBoundingClientRect().bottom || 0;
      for (const band of surfaces) {
        const rect = band.getBoundingClientRect();
        if (!rect.height || rect.top > y + radius || rect.bottom < y - radius) continue;
        const protectedAreas = exclusions(band);
        const spots = [];
        const rows = Math.max(1, Math.round(rect.height / step));
        const spacing = rect.height / rows;
        const offset = grid.phone && band !== header ? 0 : 0.5;
        for (let j = Math.max(0, Math.floor((y - radius - rect.top) / spacing)); j < rows; j++) {
          const cy = rect.top + (j + offset) * spacing;
          if (cy > y + radius) break;
          if (band !== header && cy < bar + 10) continue;
          const col = Math.ceil((Math.max(7, x - radius) - first) / step);
          for (let i = col; first + i * step < Math.min(rect.width - 7, x + radius); i++) {
            const cx = first + i * step;
            const distance = ((cx - x) ** 2 + (cy - y) ** 2) / radius ** 2;
            if (distance >= 1) continue;
            const profile = pointer.phone ? touchLight(distance, wave) : (1 - distance) ** 2;
            const light = profile * clearance(cx, cy, protectedAreas);
            if (light > 0.015)
              spots.push({ key: j + "/" + i, left: cx - rect.left, top: cy - rect.top, light });
          }
        }
        if (spots.length) active.set(band, spots);
      }
    }

    // Keep the layout reads above separate from DOM writes. Only the small
    // illuminated patch exists, and each cell keeps its own random clock.
    for (const [band, layer] of layers) {
      if (active.has(band)) continue;
      layer.root.remove();
      layers.delete(band);
    }
    for (const [band, spots] of active) {
      if (!layers.has(band)) {
        const root = document.createElement("span");
        root.className = "currency-spot";
        root.setAttribute("aria-hidden", "true");
        band.prepend(root);
        layers.set(band, { root, cells: new Map() });
      }
      const layer = layers.get(band);
      // Paint above the opaque white sky, still behind text and links.
      // Touch keeps the original stacking, even on hybrid laptops.
      if (sky?.parentElement === band) {
        if (pointer.mouse && sky.nextElementSibling !== layer.root) sky.after(layer.root);
        if (!pointer.mouse && band.firstElementChild !== layer.root) band.prepend(layer.root);
      }
      layer.root.classList.toggle("touch-spot", !!pointer.phone);
      const next = new Map();
      for (const { key, left, top, light } of spots) {
        let cell = layer.cells.get(key);
        if (!cell) {
          const el = document.createElement("i");
          const index = random(symbols.length);
          el.dataset.glyph = symbols[index];
          layer.root.append(el);
          cell = { el, index, due: now + interval() };
        }
        const { el } = cell;
        const dim = cycle(cell, now);
        if (cell.left !== left || cell.top !== top) {
          el.style.left = left + "px";
          el.style.top = top + "px";
          cell.left = left;
          cell.top = top;
        }
        if (pointer.phone) {
          // Use one transform per glyph only while the crest is passing.
          el.style.scale = light > 0.92 ? (1 + (light - 0.92) * 0.55).toFixed(3) : "";
        } else if (pointer.mouse) {
          el.style.scale = (1 + 0.4 * light).toFixed(3);
        } else if (el.style.scale) {
          el.style.scale = "";
        }
        const brightness = pointer.phone ? Math.min(1, light) : 0.84 * light;
        el.style.opacity = (brightness * intensity * dim).toFixed(3);
        next.set(key, cell);
        layer.cells.delete(key);
      }
      for (const cell of layer.cells.values()) cell.el.remove();
      layer.cells = next;
    }
  }

  function cycle(cell, now) {
    if (now >= cell.due) {
      cell.index = (cell.index + 1 + random(symbols.length - 1)) % symbols.length;
      // Keep the clock independent of frame rate.
      cell.changed = Math.max(cell.due, now - fade / 2);
      cell.due = cell.changed + interval();
      cell.el.dataset.glyph = symbols[cell.index];
    }
    return Math.min(1, (cell.due - now) / (fade / 2), (now - (cell.changed ?? -Infinity)) / (fade / 2));
  }

  function animate(now) {
    frame = pointer ? requestAnimationFrame(animate) : null;
    // Follow movement at display cadence. Idle symbol changes need only 30 fps.
    const scroll = scrollY;
    const moving = pointer && (pointer !== lastPointer || scroll !== lastScroll);
    if (pointer && !moving && now - lastPaint < 32) return;
    lastPointer = pointer;
    lastScroll = scroll;
    lastPaint = now;
    if (pointer && now >= pointer.until) pointer = null;
    // A delayed paint must not jump across the ring. Keep the fade tied to
    // real time so a slow frame never prolongs the effect after release.
    if (pointer?.phone) {
      const elapsed = Math.max(0, now - pointer.lastFrame);
      pointer.wave += Math.min(elapsed / rippleTime, 0.1);
      pointer.lastFrame = now;
    }
    const wave = pointer?.wave ?? Infinity;
    const intensity = pointer ? Math.min(1, (pointer.until - now) / fadeOut) : 0;
    if (pointer || layers.size) spotlight(now, intensity, wave);
  }

  function start() {
    if (pointer && frame == null) frame = requestAnimationFrame(animate);
  }

  function illuminate(e) {
    if (reduced.matches || e.pointerType !== "mouse") return;
    pointer = { x: e.clientX, y: e.clientY, radius: 164, mouse: true, until: Infinity };
    start();
  }

  // Browsers cancel pointer events once native scrolling starts. Passive
  // touch events continue to report the finger without taking over gestures.
  function touch(e) {
    if (reduced.matches || e.touches.length > 1 || e.type === "touchcancel") {
      pointer = null;
    } else if (e.type === "touchstart") {
      const finger = e.touches[0];
      const phone = grid?.phone;
      pointer = {
        phone,
        wave: 0,
        lastFrame: performance.now(),
        x: finger.clientX,
        y: finger.clientY - (phone ? lift : 0),
        radius: phone ? touchRadius : 104,
        until: Infinity,
      };
      start();
    } else if (pointer && e.type === "touchmove") {
      const finger = e.touches[0];
      pointer = { ...pointer, x: finger.clientX, y: finger.clientY - (pointer.phone ? lift : 0) };
    } else if (pointer && !e.touches.length) {
      pointer.until = performance.now() + (pointer.phone ? 2000 + fadeOut : 1000);
    }
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = null;
    pointer = null;
    spotlight(0, 0);
  }
  layout();
  new ResizeObserver(layout).observe(document.body);
  window.addEventListener("resize", layout, { passive: true });
  window.addEventListener("pointermove", illuminate, { passive: true });
  window.addEventListener("pointerdown", illuminate, { passive: true });
  for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
    window.addEventListener(type, touch, { passive: true, capture: true });
  }
  document.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") pointer = null;
  });
  window.addEventListener("blur", () => (pointer = null));
  document.addEventListener("visibilitychange", syncMotion);
  reduced.addEventListener("change", syncMotion);
})();
