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
    { opacity: 0, translate: "0 14px", filter: "blur(4px)" },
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

  // A short, inline name reveal on the first home visit in this tab.
  function intro() {
    const heading = document.querySelector(".hero h1");
    if (!heading || (location.hash && location.hash !== "#top") || reduce.matches || scrollY > 0)
      return false;
    try {
      if (sessionStorage.getItem("portfolio-intro")) return false;
      sessionStorage.setItem("portfolio-intro", "1");
    } catch {
      return false;
    }
    const area = heading.parentElement;
    const particles = document.createElement("div");
    particles.className = "gather";
    particles.setAttribute("aria-hidden", "true");
    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "skip-intro";
    skip.textContent = "Skip intro";
    const reveal = [];
    const events = ["scroll", "keydown", "pointerdown", "wheel", "pagehide"];
    let timer;
    function finish() {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, finish));
      reveal.forEach((a) => a?.cancel());
      skip.remove();
      particles.remove();
      finishers.delete(finish);
    }
    try {
      const origin = area.getBoundingClientRect();
      const small = innerWidth <= 740;
      const chars = "₹$€£¥₩₽₺₫฿";
      // Target each word in its actual rendered location, even on narrow screens.
      heading.querySelectorAll(".word").forEach((word, i) => {
        const rect = word.getBoundingClientRect();
        const size = small ? 11 : 15;
        const n = Math.ceil(rect.width / size) * 2;
        for (let j = 0; j < n; j++) {
          const glyph = document.createElement("span");
          glyph.textContent = chars[Math.floor(Math.random() * chars.length)];
          const x = rect.left - origin.left + (rect.width * (j + 0.5)) / n;
          const y = rect.top - origin.top + rect.height * (j % 2 ? 0.57 : 0.26);
          glyph.style.left = x + "px";
          glyph.style.top = y + "px";
          const dx = (Math.random() - 0.5) * (small ? 135 : 320);
          const dy = (Math.random() - 0.5) * (small ? 70 : 150);
          particles.append(glyph);
          reveal.push(
            play(
              glyph,
              [
                { opacity: 0, transform: "translate(" + dx + "px," + dy + "px) scale(.7)" },
                { opacity: 0.85, offset: 0.32 },
                { opacity: 0.68, transform: "translate(0,0)", offset: 0.7 },
                { opacity: 0, transform: "scale(.3)" },
              ],
              660,
              Math.random() * 115 + i * 42,
            ),
          );
        }
        reveal.push(
          play(word, [{ opacity: 0, translate: "0 10px", filter: "blur(5px)" }, rise[1]], 430, 260 + 75 * i),
        );
      });
      area.append(particles, skip);
      timer = setTimeout(finish, 950);
      finishers.add(finish);
      skip.onclick = finish;
      events.forEach((event) => window.addEventListener(event, finish, { passive: true }));
      return true;
    } catch {
      finish();
      return false;
    }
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
  const presenting = intro();
  for (const group of document.querySelectorAll(".home main>section,.case main>.wrap>*,footer>.wrap")) {
    const selector = group.matches(".work")
      ? ".row,.card"
      : group.matches(".hero")
        ? ".status,.bio,.actions"
        : ":scope > :not(dialog, h1,h2,h3)";
    group.querySelectorAll(selector).forEach((item, i) => {
      whenVisible(item, () => play(item, rise, 420, Math.min(i, 3) * 45));
    });
  }
  for (const heading of document.querySelectorAll("main :is(h1,h2,h3), footer h2")) {
    if (presenting && heading.matches(".hero h1")) continue;
    whenVisible(heading, () =>
      heading.querySelectorAll(".word").forEach((word, i) =>
        play(
          word,
          [
            { opacity: 0, translate: "0 .32em" },
            { opacity: 1, translate: "0 0" },
          ],
          360,
          Math.min(i, 5) * 36,
        ),
      ),
    );
  }
  for (const el of document.querySelectorAll(".highlights strong,.headline strong,.numbers strong")) {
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
