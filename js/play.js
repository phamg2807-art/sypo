// The playground: an editor, a list of mistakes, and the running app.
import { compile } from "../compiler/index.js";
import { startApp } from "../compiler/runtime.js";
import { toHtml } from "../compiler/html.js";
import { highlight } from "./highlight.js";

const DRAFT = "sypo-draft";
const $ = (id) => document.getElementById(id);
const editor = $("source");
const example = $("example");
const storage = {
  load: () => { try { return localStorage.getItem(DRAFT); } catch { return null; } },
  save: (text) => { try { localStorage.setItem(DRAFT, text); } catch {} },
};

// Colours the code, lists mistakes and returns the compiled app.
function refresh() {
  const result = compile(editor.value);
  $("colours").innerHTML = highlight(editor.value, "sypo");
  const lines = $("colours").children;

  $("mistakes").replaceChildren(...result.errors.map(({ line, col, message }) => {
    lines[line - 1]?.classList.add("has-mistake");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `Line ${line}`;
    button.addEventListener("click", () => goTo(line, col));
    const item = document.createElement("li");
    item.append(button, ` ${message}`);
    return item;
  }));
  const count = result.errors.length;
  $("status").textContent = count === 0 ? "No mistakes found." : count === 1 ? "1 mistake to fix:" : `${count} mistakes to fix:`;
  $("download").disabled = count > 0;
  return result;
}

function goTo(line, col) {
  const before = editor.value.split("\n").slice(0, line - 1).join("\n");
  const position = before.length + (line > 1 ? 1 : 0) + col - 1;
  editor.focus();
  editor.setSelectionRange(position, position);
}

function run() {
  const result = refresh();
  if (result.errors.length) {
    $("status").textContent = `The app did not start. ${$("status").textContent}`;
    return;
  }
  $("app-name").textContent = result.name;
  $("output").textContent = result.js;
  startApp($("app"), new Function("ui", result.js));
}

async function openExample(id) {
  const response = await fetch(`examples/${id}.sp`);
  if (!response.ok) return;
  editor.value = await response.text();
  storage.save(editor.value);
  example.value = "";
  run();
}

function insert(text) {
  editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, "end");
  editor.dispatchEvent(new Event("input"));
}

editor.addEventListener("input", () => { storage.save(editor.value); refresh(); });

// Tab indents. After Escape, Tab moves on as usual, so keyboard users can leave.
let tabLeaves = false;
editor.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { tabLeaves = true; return; }
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    run();
  } else if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    const line = editor.value.slice(0, editor.selectionStart).split("\n").at(-1);
    insert(`\n${line.match(/^\s*/)[0]}${line.trimEnd().endsWith("{") ? "\t" : ""}`);
  } else if (event.key === "Tab" && !event.shiftKey && !tabLeaves) {
    event.preventDefault();
    insert("\t");
  }
  if (event.key !== "Shift") tabLeaves = false;
});

$("run").addEventListener("click", run);
example.addEventListener("change", () => openExample(example.value));
$("download").addEventListener("click", () => {
  const result = compile(editor.value);
  const url = URL.createObjectURL(new Blob([toHtml(result)], { type: "text/html" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "app.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// play.html#lesson-3 opens that example. Otherwise continue the saved draft.
const linked = location.hash.slice(1);
if (/^lesson-[1-8]$/.test(linked)) {
  openExample(linked);
} else {
  editor.value = storage.load() ?? editor.value;
  run();
}
