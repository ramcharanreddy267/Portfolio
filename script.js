const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  navLinks.classList.toggle("open", !isOpen);
});

navLinks?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    navLinks.classList.remove("open");
  });
});

const revealElements = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealElements.forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index * 90, 360)}ms`;
  revealObserver.observe(element);
});

document.querySelector("#year").textContent = new Date().getFullYear();

const cursor = document.querySelector(".cursor");
let cursorX = -100;
let cursorY = -100;
let renderedCursorX = -100;
let renderedCursorY = -100;

window.addEventListener("mousemove", (event) => {
  cursorX = event.clientX;
  cursorY = event.clientY;
});

function animateCursor() {
  renderedCursorX += (cursorX - renderedCursorX) * 0.18;
  renderedCursorY += (cursorY - renderedCursorY) * 0.18;
  cursor?.style.setProperty("left", `${renderedCursorX}px`);
  cursor?.style.setProperty("top", `${renderedCursorY}px`);
  requestAnimationFrame(animateCursor);
}

animateCursor();

document.querySelectorAll("a, button, .project-visual").forEach((element) => {
  element.addEventListener("mouseenter", () => cursor?.classList.add("hovering"));
  element.addEventListener("mouseleave", () => cursor?.classList.remove("hovering"));
});

const progress = document.querySelector(".scroll-progress");

function updateScrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
  progress?.style.setProperty("transform", `scaleX(${ratio})`);
}

window.addEventListener("scroll", updateScrollProgress, { passive: true });
updateScrollProgress();

const heroArt = document.querySelector(".hero-art");
const orb = document.querySelector(".orb");

heroArt?.addEventListener("mousemove", (event) => {
  const rect = heroArt.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  orb?.style.setProperty("transform", `translate(${x * 18}px, ${y * 18}px) rotate(${x * 5}deg)`);
});

heroArt?.addEventListener("mouseleave", () => {
  orb?.style.setProperty("transform", "");
});

document.querySelectorAll(".button, .contact-link").forEach((element) => {
  element.addEventListener("mousemove", (event) => {
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    element.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
  });

  element.addEventListener("mouseleave", () => {
    element.style.transform = "";
  });
});

document.querySelectorAll(".project-visual").forEach((visual) => {
  visual.addEventListener("mousemove", (event) => {
    const rect = visual.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    visual.style.transform = `perspective(900px) rotateY(${x * 3}deg) rotateX(${y * -3}deg) scale(0.992)`;
  });

  visual.addEventListener("mouseleave", () => {
    visual.style.transform = "";
  });
});
