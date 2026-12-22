// Optional enhancements only. Starting or cancelling an animation never gates navigation.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!Element.prototype.animate || !window.IntersectionObserver) return;
  // Older browsers still receive a brief arrival transition on internal links.
  if (
    !reduce.matches &&
    !("PageRevealEvent" in window) &&
    document.referrer &&
    new URL(document.referrer).origin === location.origin
  ) {
    document.querySelector("main").animate(
      [
        { opacity: 0.55, translate: "0 9px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 250, easing: "ease-out" },
    );
  }
  const running = new Set();
  const finishers = new Set();
  const ease = "cubic-bezier(.2,.72,.24,1)";
  function play(el, frames, duration, delay = 0) {
    if (reduce.matches) return;
    const animation = el.animate(frames, { duration, delay, fill: "backwards", easing: ease });
    running.add(animation);
    animation.oncancel = animation.onfinish = () => running.delete(animation);
    return animation;
  }
  function stop() {
    for (const end of finishers) end();
    for (const animation of running) animation.cancel();
    running.clear();
  }
  reduce.addEventListener("change", stop);
  addEventListener("pagehide", stop);
  const rise = [
    { opacity: 0, translate: "0 9px", filter: "blur(2px)" },
    { opacity: 1, translate: "0 0", filter: "blur(0px)" },
  ];

  // Keep the final, formatted text in the accessibility tree and reserve its width.
  function count(el) {
    const text = el.textContent;
    const match = text.match(/[\d,]+(?:\.\d+)?/);
    if (!match || reduce.matches) return;
    const number = Number(match[0].replaceAll(",", ""));
    const digits = match[0].split(".")[1]?.length || 0;
    const format = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    const slot = document.createElement("span");
    const label = document.createElement("span");
    label.textContent = text;
    slot.className = "counting";
    slot.append(label);
    let frame;
    const fallback = setTimeout(finish, 740);
    function finish() {
      clearTimeout(fallback);
      cancelAnimationFrame(frame);
      slot.replaceWith(text);
      finishers.delete(finish);
    }
    const start = performance.now();
    function tick(now) {
      const t = Math.max(0, (now - start) / 520);
      if (t >= 1 || !slot.isConnected) return finish();
      slot.dataset.frame = text.replace(match[0], format.format(number * (1 - (1 - t) ** 3)));
      frame = requestAnimationFrame(tick);
    }
    finishers.add(finish);
    el.replaceChildren(slot);
    tick(start);
  }

  const tasks = new WeakMap();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!reduce.matches && !target.contains(document.activeElement)) tasks.get(target)();
      }
    },
    { rootMargin: "0px 0px 12px" },
  );
  function whenVisible(el, fn) {
    if (!el || tasks.has(el)) return;
    tasks.set(el, fn);
    observer.observe(el);
  }

  // Keep links, line breaks and original spaces intact.
  for (const heading of document.querySelectorAll("main h1, main h2, main h3, footer h2")) {
    if (heading.closest(".hero, .work")) continue;
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      node.replaceWith(
        ...node.data.split(/(\s+)/).map((text) => {
          if (!text.trim()) return text;
          const word = document.createElement("span");
          word.className = "word";
          word.textContent = text;
          return word;
        }),
      );
    }
  }

  for (const group of document.querySelectorAll(".home main>section,.case main>.wrap>*,footer>.wrap")) {
    // The opening view and project findings are readable from the first paint.
    if (group.matches(".hero, .work")) continue;
    const selector = ":scope > :not(dialog, h1, h2, h3)";
    group.querySelectorAll(selector).forEach((item, i) => {
      whenVisible(item, () => play(item, rise, 420, Math.min(i, 3) * 36));
    });
  }
  for (const heading of document.querySelectorAll("main :is(h1,h2,h3), footer h2")) {
    if (heading.closest(".hero, .work")) continue;
    whenVisible(heading, () =>
      heading.querySelectorAll(".word").forEach((word, i) =>
        play(
          word,
          [
            { opacity: 0, translate: "0 .2em" },
            { opacity: 1, translate: "0 0" },
          ],
          360,
          Math.min(i, 5) * 36,
        ),
      ),
    );
  }
  for (const el of document.querySelectorAll(".highlights strong,.numbers strong")) {
    whenVisible(el, () => count(el));
  }
  function watchCharts() {
    document.querySelectorAll(".chart,.series,.plot").forEach((chart) => {
      if (!chart.children.length) return;
      whenVisible(chart, () => {
        const trace = chart.querySelector(".trace");
        if (trace) {
          play(
            trace,
            [
              { strokeDasharray: "1", strokeDashoffset: 1 },
              { strokeDasharray: "1", strokeDashoffset: 0 },
            ],
            600,
          );
          play(chart.querySelector("path:not(.trace)"), [{ opacity: 0 }, { opacity: 1 }], 450, 90);
        }
        chart.querySelectorAll("i").forEach((bar, i) => {
          const vertical = chart.matches(".series");
          const origin = vertical
            ? "bottom"
            : bar.closest("button").querySelector("strong").textContent.startsWith("-")
              ? "right"
              : "left";
          play(
            bar,
            [
              { transformOrigin: origin, transform: vertical ? "scaleY(0)" : "scaleX(0)" },
              { transformOrigin: origin, transform: "none" },
            ],
            410,
            i * 18,
          );
        });
      });
    });
  }
  document.addEventListener("chartsready", watchCharts);
  watchCharts();

  const magnetic = ".button,.theme-toggle,.toggle,.reset,.modes button,.reader-tools button,.preview";
  const glow = document.createElement("div");
  glow.className = "cursor-light";
  glow.setAttribute("aria-hidden", "true");
  let active;
  function release() {
    if (active) active.style.removeProperty("translate");
    active = null;
    glow.remove();
  }
  document.addEventListener(
    "pointermove",
    (e) => {
      if (reduce.matches || e.pointerType !== "mouse" || !matchMedia("(pointer:fine)").matches) return;
      const next = e.target.closest(magnetic);
      if (active !== next) release();
      if (!glow.isConnected) document.body.append(glow);
      glow.style.transform = "translate3d(" + (e.clientX - 150) + "px," + (e.clientY - 150) + "px,0)";
      if (!next || next.disabled) return;
      active = next;
      const r = next.getBoundingClientRect();
      const pull = (d) => Math.max(-4, Math.min(4, d * 0.14)) + "px";
      next.style.translate =
        pull(e.clientX - r.left - r.width / 2) + " " + pull(e.clientY - r.top - r.height / 2);
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", release);
  reduce.addEventListener("change", release);
  addEventListener("blur", release);
  addEventListener("pagehide", release);
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest(magnetic + ",.dots button");
      if (!target || reduce.matches) return;
      const r = target.getBoundingClientRect();
      const circle = document.createElement("span");
      circle.className = "ripple";
      const x = (e.detail ? e.clientX : r.left + r.width / 2) - r.left;
      const y = (e.detail ? e.clientY : r.top + r.height / 2) - r.top;
      Object.assign(circle.style, {
        left: r.left + "px",
        top: r.top + "px",
        width: r.width + "px",
        height: r.height + "px",
        backgroundPosition: "center",
        background: "radial-gradient(circle at " + x + "px " + y + "px, var(--teal),transparent 85%)",
      });
      (target.closest("dialog") || document.body).append(circle);
      const pos = " at " + x + "px " + y + "px)";
      const animation = play(
        circle,
        [
          { opacity: 0.42, clipPath: "circle(0px" + pos },
          { opacity: 0, clipPath: "circle(" + Math.hypot(r.width, r.height) + "px" + pos },
        ],
        400,
      );
      animation.finished.then(
        () => circle.remove(),
        () => circle.remove(),
      );
    },
    true,
  );
})();
