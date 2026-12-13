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
  ".section-heading, .profile-intro, .profile-detail, .project-feature, .focus-item, .contact-copy, .contact-links a"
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

// GitHub Pages returns a 404 until the résumé has been uploaded.
const resumeNotice = document.createElement("div");
resumeNotice.setAttribute("role", "status");
document.body.append(resumeNotice);
let noticeTimeout;
document.querySelectorAll('a[href="assets/resume.pdf"]').forEach(link => {
  link.addEventListener("click", async event => {
    event.preventDefault();
    try {
      const response = await fetch(link.href, { cache: "no-store" });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
        throw new Error("PDF unavailable");
      }
      const download = document.createElement("a");
      download.href = URL.createObjectURL(await response.blob());
      download.download = "resume.pdf";
      download.click();
      setTimeout(() => URL.revokeObjectURL(download.href), 60000);
    } catch {
      resumeNotice.className = "resume-note";
      resumeNotice.textContent = "The résumé is currently unavailable.";
      clearTimeout(noticeTimeout);
      noticeTimeout = setTimeout(() => {
        resumeNotice.className = "";
        resumeNotice.textContent = "";
      }, 3500);
    }
  });
});
