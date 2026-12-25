// Home page demo: compiles the Sypo code shown on the page and runs it.
// Then links each line of code with the part of the app it describes.
import { compile } from "../compiler/index.js";
import { startApp } from "../compiler/runtime.js";
import { highlight } from "./highlight.js";

const demo = document.querySelector(".demo");
const code = demo.querySelector("code");
const source = code.textContent; // highlight.js leaves this block to us
code.innerHTML = highlight(source, "sypo");
const lines = demo.querySelectorAll(".line");
const screen = demo.querySelector(".phone-screen");

startApp(screen, new Function("ui", compile(source).js));
const text = screen.querySelector("p");
text.dataset.part = "text";
text.setAttribute("aria-live", "polite");
screen.querySelector("button").dataset.part = "button";

// Which part of the app each line of code describes.
const LINE_PARTS = ["title", "text", "screen", "text", "button", "button", "button", "screen"];
LINE_PARTS.forEach((part, i) => {
  lines[i].dataset.part = part;
  lines[i].tabIndex = 0;
  lines[i].setAttribute("role", "button");
});

// Shows the current count next to the line that remembers it.
const live = document.createElement("span");
live.className = "live-value";
live.setAttribute("aria-hidden", "true");
lines[1].append(live);
const updateLive = () => { live.textContent = `now ${text.textContent.match(/\d+$/)}`; };
screen.addEventListener("click", updateLive);
updateLive();

function link(event) {
  const part = event.target.closest?.("[data-part]")?.dataset.part;
  for (const el of demo.querySelectorAll("[data-part]")) {
    el.classList.toggle("is-linked", el.dataset.part === part);
  }
}
for (const type of ["pointerover", "focusin", "click"]) demo.addEventListener(type, link);
demo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") link(e); });
