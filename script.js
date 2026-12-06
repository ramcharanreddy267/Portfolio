const menu = document.querySelector(".menu");
const mobileNav = document.querySelector(".mobile-nav");

menu?.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") === "true";
  menu.setAttribute("aria-expanded", String(!open));
  menu.classList.toggle("open", !open);
  mobileNav?.classList.toggle("open", !open);
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menu?.setAttribute("aria-expanded", "false");
    menu?.classList.remove("open");
    mobileNav.classList.remove("open");
  });
});

document.querySelectorAll(".fact").forEach((fact) => {
  fact.addEventListener("click", () => {
    const open = fact.classList.contains("fact-open");
    document.querySelectorAll(".fact").forEach((item) => {
      item.classList.remove("fact-open");
      item.setAttribute("aria-expanded", "false");
      item.querySelector("i").textContent = "+";
    });
    if (!open) {
      fact.classList.add("fact-open");
      fact.setAttribute("aria-expanded", "true");
      fact.querySelector("i").textContent = "−";
    }
  });
});

const topbar = document.querySelector(".topbar");
const progress = document.querySelector(".progress");
function updateScroll() {
  topbar?.classList.toggle("fixed", window.scrollY > 620);
  const available = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = available > 0 ? window.scrollY / available : 0;
  progress?.style.setProperty("transform", `scaleX(${ratio})`);
}
window.addEventListener("scroll", updateScroll, { passive: true });
updateScroll();

document.querySelectorAll(
  ".section-index, .profile-main, .projects-head, .project-card, .capabilities-main, .capability-card, .contact .section-kicker, .contact h2, .contact-links a, .skill-cloud span"
).forEach((element) => element.classList.add("reveal"));

const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  revealElements.forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index * 90, 270)}ms`;
    observer.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("visible"));
}

const sections = document.querySelectorAll("#profile, #projects, #skills, #contact");
const navLinks = document.querySelectorAll(".nav a[href^='#']");
if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle("current", link.getAttribute("href") === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  sections.forEach((section) => sectionObserver.observe(section));
}

const cursor = document.querySelector(".cursor");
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
  cursorRenderX += (cursorX - cursorRenderX) * .2;
  cursorRenderY += (cursorY - cursorRenderY) * .2;
  cursor?.style.setProperty("left", `${cursorRenderX}px`);
  cursor?.style.setProperty("top", `${cursorRenderY}px`);
  requestAnimationFrame(animateCursor);
}
if (window.matchMedia("(pointer:fine)").matches) animateCursor();

document.querySelectorAll("a,button,.project-card").forEach((element) => {
  element.addEventListener("mouseenter", () => cursor?.classList.add("active"));
  element.addEventListener("mouseleave", () => cursor?.classList.remove("active"));
});

const focusCard = document.querySelector(".focus-card");
const heroVisual = document.querySelector(".hero-visual");
heroVisual?.addEventListener("mousemove", (event) => {
  const rect = heroVisual.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  focusCard?.style.setProperty("transform", `rotateY(${x * 7}deg) rotateX(${y * -7}deg)`);
});
heroVisual?.addEventListener("mouseleave", () => focusCard?.style.setProperty("transform", ""));

const modal = document.querySelector(".project-modal");
const modalTitle = document.querySelector("#modal-title");
const modalClose = document.querySelector(".modal-close");
document.querySelectorAll(".project-card button").forEach((button) => {
  button.addEventListener("click", () => {
    if (!modal) return;
    modalTitle.textContent = button.closest(".project-card")?.dataset.project || "";
    if (typeof modal.showModal === "function") modal.showModal();
  });
});
modalClose?.addEventListener("click", () => modal?.close());
modal?.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();
