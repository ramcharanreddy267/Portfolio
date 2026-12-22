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
// Preserve the main navigation while showing the current part of a long case study.
const sectionLabel = document.querySelector(".brand span");
const sectionLabels = [
  "Finance Portfolio",
  "Results",
  "Conclusion",
  "Overview",
  "Method",
  "Scenario",
  "Sensitivity",
  "Risks",
  "Model tables",
  "Report",
  "Next project",
  "Contact",
];
const bands = isHome ? [] : [...document.querySelectorAll(".case main>.wrap>*, footer")];
if (!isHome) sectionLabel.parentNode.setAttribute("aria-label", "PRR · Finance Portfolio");
const progress = document.querySelector(".progress");
function activeSection() {
  const remaining = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = Math.max(0, Math.min(100, (100 * scrollY) / Math.max(1, remaining))) + "%";
  header.classList.toggle("scrolled", scrollY > 8);
  let current = isHome ? 0 : 1;
  if (isHome) {
    if (document.querySelector("#projects").getBoundingClientRect().top < 150) current = 1;
    if (document.querySelector("#profile").getBoundingClientRect().top < innerHeight * 0.5) current = 2;
  }
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  if (atEnd && scrollY > 0 && (!isHome || location.hash !== "#profile")) current = 3;
  if (!isHome) {
    const index = atEnd
      ? bands.length - 1
      : bands.findLastIndex((band) => band.getBoundingClientRect().top <= innerHeight * 0.4);
    const label = sectionLabels[index] || sectionLabels[0];
    if (sectionLabel.textContent !== label) sectionLabel.textContent = label;
  }
  sections.forEach((a, i) => {
    if (i === current) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
}
activeSection();
addEventListener("scroll", activeSection, { passive: true });
addEventListener("resize", activeSection);
addEventListener("hashchange", activeSection);
if ("ResizeObserver" in window) new ResizeObserver(activeSection).observe(document.body);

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
        cards.classList.toggle("swipe", i === 2);
        cards.scrollLeft = 0;
        select(dots, 0);
        activeSection();
      }),
  );
  matchMedia("(max-width: 740px)").addEventListener("change", (event) => {
    if (!event.matches && cards.classList.contains("swipe")) modes[0].click();
  });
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
      if (!cards.classList.contains("swipe")) return;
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
      card.style.setProperty("--spot-x", e.clientX - r.left + "px");
      card.style.setProperty("--spot-y", e.clientY - r.top + "px");
      card.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 3 + "deg");
      card.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 4 + "deg");
    };
    card.onpointerleave = () => card.removeAttribute("style");
  }
}
