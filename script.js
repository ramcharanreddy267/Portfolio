const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  primaryNav?.classList.toggle("open", !isOpen);
});

primaryNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("open");
  });
});

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index * 70, 210)}ms`;
    observer.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("visible"));
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const header = document.querySelector(".site-header");
const readingProgress = document.querySelector(".reading-progress");

function updateScrollEffects() {
  const y = window.scrollY;
  header?.classList.toggle("scrolled", y > 620);

  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? y / scrollable : 0;
  readingProgress?.style.setProperty("transform", `scaleX(${ratio})`);
}

window.addEventListener("scroll", updateScrollEffects, { passive: true });
updateScrollEffects();

const cursor = document.querySelector(".cursor-dot");
let cursorX = -30;
let cursorY = -30;
let cursorRenderX = -30;
let cursorRenderY = -30;

window.addEventListener("mousemove", (event) => {
  cursorX = event.clientX;
  cursorY = event.clientY;
  if (cursor) cursor.style.opacity = "1";
});

window.addEventListener("mouseleave", () => {
  if (cursor) cursor.style.opacity = "0";
});

function animateCursor() {
  cursorRenderX += (cursorX - cursorRenderX) * 0.22;
  cursorRenderY += (cursorY - cursorRenderY) * 0.22;
  cursor?.style.setProperty("left", `${cursorRenderX}px`);
  cursor?.style.setProperty("top", `${cursorRenderY}px`);
  requestAnimationFrame(animateCursor);
}

if (window.matchMedia("(pointer: fine)").matches) animateCursor();

document.querySelectorAll("a, button, .project-card").forEach((element) => {
  element.addEventListener("mouseenter", () => cursor?.classList.add("active"));
  element.addEventListener("mouseleave", () => cursor?.classList.remove("active"));
});

document.querySelectorAll(".project-card").forEach((card) => {
  card.addEventListener("mousemove", (event) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `translateY(-7px) rotateY(${x * 2.2}deg) rotateX(${y * -2.2}deg)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
});

document.querySelectorAll(".button").forEach((button) => {
  button.addEventListener("mousemove", (event) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    button.style.transform = `translate(${x * 0.08}px, ${y * 0.08}px)`;
  });

  button.addEventListener("mouseleave", () => {
    button.style.transform = "";
  });
});
