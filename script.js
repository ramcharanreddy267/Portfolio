const nav = document.querySelector("nav");
const toggle = document.querySelector(".toggle");
function menu(open) {
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
}
toggle.onclick = () => menu(!nav.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!toggle.contains(e.target)) menu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) menu(false);
});

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover:hover) and (pointer:fine)");
const header = document.querySelector("header");
const sections = [...nav.querySelectorAll("a")];
const isHome = document.body.classList.contains("home");
function activeSection() {
  header.classList.toggle("scrolled", scrollY > 8);
  let current = isHome ? 0 : 1;
  if (isHome) {
    if (document.querySelector("#projects").getBoundingClientRect().top < 150) current = 1;
    if (document.querySelector("#profile").getBoundingClientRect().top < innerHeight * 0.5) current = 2;
  }
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  if (atEnd && scrollY > 0 && (!isHome || location.hash !== "#profile")) current = 3;
  sections.forEach((a, i) => {
    if (i === current) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
}
activeSection();
addEventListener("scroll", activeSection, { passive: true });
addEventListener("resize", activeSection);
addEventListener("hashchange", activeSection);

if (isHome) {
  const hero = document.querySelector(".hero");
  const cards = document.querySelector(".cards");
  const modes = document.querySelectorAll(".modes button");
  const dots = [...document.querySelectorAll(".dots button")];
  const projects = [...cards.children];
  function select(buttons, index) {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
  }
  modes.forEach(
    (button, i) =>
      (button.onclick = () => {
        select(modes, i);
        cards.classList.toggle("compact", i === 1);
        cards.scrollLeft = 0;
        select(dots, 0);
        activeSection();
      }),
  );
  dots.forEach(
    (dot, i) =>
      (dot.onclick = () => {
        cards.scrollTo({
          left: projects[i].offsetLeft - projects[0].offsetLeft,
          behavior: reduced.matches ? "instant" : "smooth",
        });
      }),
  );
  cards.addEventListener(
    "scroll",
    () => {
      const distance = projects.map((card) =>
        Math.abs(card.getBoundingClientRect().x + card.offsetWidth / 2 - innerWidth / 2),
      );
      select(dots, distance.indexOf(Math.min(...distance)));
    },
    { passive: true },
  );

  hero.onpointermove = (e) => {
    if (reduced.matches || !finePointer.matches) return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty("--x", e.clientX - rect.left + "px");
    hero.style.setProperty("--y", e.clientY - rect.top + "px");
  };
  for (const card of projects) {
    card.onpointermove = (e) => {
      if (reduced.matches || !finePointer.matches) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 5 + "deg");
      card.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 6 + "deg");
    };
    card.onpointerleave = () => card.removeAttribute("style");
  }
}

// Only animate items as they come into view. A failed or unsupported animation
// cannot leave a hidden class or inline styles behind.
if ("IntersectionObserver" in window && Element.prototype.animate) {
  const running = new Set();
  const delays = new WeakMap();
  function rise(element) {
    const animation = element.animate(
      [
        { opacity: 0, translate: "0 14px", filter: "blur(4px)" },
        { opacity: 1, translate: "0 0", filter: "blur(0px)" },
      ],
      {
        duration: 420,
        delay: delays.get(element),
        easing: "cubic-bezier(.2,.72,.24,1)",
        fill: "backwards",
      },
    );
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (reduced.matches || target.contains(document.activeElement)) continue;
        rise(target);
      }
    },
    { rootMargin: "0px 0px 12px" },
  );
  const groups = document.querySelectorAll(".home main > section, .case main > .wrap > *, footer > .wrap");
  for (const group of groups) {
    const items = group.matches(".work")
      ? group.querySelectorAll(".row, .card")
      : group.querySelectorAll(":scope > :not(.sky, dialog)");
    items.forEach((item, i) => {
      delays.set(item, Math.min(i, 3) * 45);
      observer.observe(item);
    });
  }
  reduced.addEventListener("change", () => {
    if (reduced.matches) for (const animation of running) animation.cancel();
  });
}
