// Resolve the palette before stylesheets paint. Only an explicit choice is saved.
(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "portfolio-theme";
  let choice;
  let button;

  function apply() {
    const mode = choice || (system.matches ? "dark" : "light");
    if (button) {
      const label = mode === "dark" ? "Switch to light mode" : "Switch to dark mode";
      button.setAttribute("aria-label", label);
      button.title = label;
    }
    if (root.dataset.theme !== mode) {
      root.dataset.theme = mode;
      window.dispatchEvent(new Event("themechange"));
    }
  }

  function restore() {
    try {
      const value = localStorage.getItem(key);
      choice = value === "dark" || value === "light" ? value : null;
    } catch {
      // Storage can be disabled in private browsing.
    }
    apply();
  }
  restore();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restore();
  });
  document.addEventListener("DOMContentLoaded", () => {
    button = document.querySelector(".theme-toggle");
    if (!button) return;
    apply();
    button.addEventListener("click", () => {
      choice = root.dataset.theme === "dark" ? "light" : "dark";
      apply();
      try {
        localStorage.setItem(key, choice);
      } catch {
        // Keep the toggle functional even when the preference cannot be saved.
      }
    });
  });
})();
