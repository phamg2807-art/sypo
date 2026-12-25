// Home page demo. This imitates the counter app in plain JavaScript:
// it does not read or run the Sypo code, because there is no compiler yet.
// Runs after highlight.js, which creates the .line elements.
(() => {
  const demo = document.querySelector(".demo");
  const lines = demo.querySelectorAll(".line");
  const text = demo.querySelector("[data-part=text]");
  const button = demo.querySelector(".phone-button");

  // Which part of the app each line of code describes.
  const LINE_PARTS = ["title", "text", "screen", "text", "button", "button", "button", "screen"];
  LINE_PARTS.forEach((part, i) => {
    lines[i].dataset.part = part;
    lines[i].tabIndex = 0;
    lines[i].setAttribute("role", "button");
  });

  const live = document.createElement("span");
  live.className = "live-value";
  live.setAttribute("aria-hidden", "true");
  lines[1].append(live);

  let count = 0;
  function render() {
    text.textContent = `Taps so far: ${count}`;
    live.textContent = `now ${count}`;
  }
  button.addEventListener("click", () => { count += 1; render(); });
  render();

  function link(event) {
    const part = event.target.closest?.("[data-part]")?.dataset.part;
    for (const el of demo.querySelectorAll("[data-part]")) {
      el.classList.toggle("is-linked", el.dataset.part === part);
    }
  }
  for (const type of ["pointerover", "focusin", "click"]) demo.addEventListener(type, link);
  demo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") link(e); });
})();
