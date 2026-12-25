// Loaded in <head> so the right colours are set before the page is drawn.
// Order of preference: the visitor's saved choice, then the system setting.
(() => {
  const KEY = "sypo-theme";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");

  // Storage can be blocked by the browser; the site still works without it.
  const load = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (theme) => { try { localStorage.setItem(KEY, theme); } catch {} };

  function apply(theme) {
    root.dataset.theme = theme;
    const button = document.querySelector(".theme-toggle");
    if (button) button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  const current = () => load() || (system.matches ? "dark" : "light");
  apply(current());
  system.addEventListener("change", () => apply(current()));

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme-toggle");
    button.hidden = false;
    apply(root.dataset.theme);
    button.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      save(next);
      apply(next);
    });
  });
})();
