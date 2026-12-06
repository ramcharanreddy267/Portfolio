const menuButton = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

function closeMenu() {
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Open navigation");
  primaryNav?.classList.remove("is-open");
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  primaryNav?.classList.toggle("is-open", !isOpen);
});

primaryNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("click", (event) => {
  if (!primaryNav?.classList.contains("is-open")) return;
  if (event.target instanceof Node && !primaryNav.contains(event.target) && !menuButton?.contains(event.target)) {
    closeMenu();
  }
});

document.querySelectorAll(".profile-detail summary").forEach((summary) => {
  summary.addEventListener("click", () => {
    const current = summary.parentElement;
    if (!(current instanceof HTMLDetailsElement) || current.open) return;
    document.querySelectorAll(".profile-detail").forEach((detail) => {
      if (detail !== current) detail.open = false;
    });
  });
});

const progress = document.querySelector(".scroll-progress");
function updateScrollProgress() {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = range > 0 ? Math.min(window.scrollY / range, 1) : 0;
  progress?.style.setProperty("transform", `scaleX(${ratio})`);
}

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
updateScrollProgress();

const revealElements = document.querySelectorAll(
  ".section-rail, .section-heading, .profile-intro, .profile-detail, .project-row, .focus-item, .contact-copy, .contact-links a"
);
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: .12 });

  revealElements.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.transitionDelay = `${Math.min(index % 5, 4) * 55}ms`;
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

const sectionObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        document.querySelectorAll(".primary-nav a[href^='#']").forEach((link) => {
          link.classList.toggle("current", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" })
  : null;

document.querySelectorAll("#profile, #projects, #focus, #contact").forEach((section) => {
  sectionObserver?.observe(section);
});

const projectDialog = document.querySelector(".project-dialog");
const projectFields = {
  title: document.querySelector("#dialog-title"),
  objective: document.querySelector("#dialog-objective"),
  method: document.querySelector("#dialog-method"),
  analysis: document.querySelector("#dialog-analysis"),
  findings: document.querySelector("#dialog-findings"),
  deliverable: document.querySelector("#dialog-deliverable")
};

document.querySelectorAll(".project-row").forEach((button) => {
  button.addEventListener("click", () => {
    if (!(projectDialog instanceof HTMLDialogElement)) return;
    projectFields.title.textContent = button.dataset.title || "Project";
    projectFields.objective.textContent = button.dataset.objective || "To be defined.";
    projectFields.method.textContent = button.dataset.method || "To be defined.";
    projectFields.analysis.textContent = button.dataset.analysis || "To be completed.";
    projectFields.findings.textContent = button.dataset.findings || "To be added after completion.";
    projectFields.deliverable.textContent = button.dataset.deliverable || "To be added.";
    projectDialog.showModal();
  });
});

projectDialog?.addEventListener("click", (event) => {
  if (event.target === projectDialog) projectDialog.close();
});

const analysisVisual = document.querySelector(".analysis-visual");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (analysisVisual && !reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  const hero = document.querySelector(".hero-art");
  hero?.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    analysisVisual.style.transform = `perspective(900px) rotateY(${x * 3}deg) rotateX(${y * -3}deg)`;
  });
  hero?.addEventListener("pointerleave", () => {
    analysisVisual.style.transform = "";
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());
