// Colours code. Every <code data-lang="sypo|rust"> on the page is coloured on
// load, and play.js uses highlight() for the editor. Each line becomes a
// <span class="line">. To support new syntax, add the word to KEYWORDS.
const words = (list) => new Set(list.split(" "));
const KEYWORDS = {
  sypo: words("app remember screen show button if else for in has maybe nothing true false and or not of"),
  rust: words("use struct impl for fn mut self if let pub crate"),
};
const TOKEN = /(\/\/.*)|("(?:\\.|[^"\\])*"?)|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{M}\p{N}_]*!?)/gu;

const escape = (text) =>
  text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const span = (type, html) => `<span class="t-${type}">${html}</span>`;

function highlightLine(line, keywords) {
  let html = "";
  let end = 0;
  for (const match of line.matchAll(TOKEN)) {
    const [text, comment, string, number] = match;
    const safe = escape(text);
    html += escape(line.slice(end, match.index));
    end = match.index + text.length;

    if (comment) html += span("comment", safe);
    else if (string) html += span("string", safe.replace(/\\.|\{[^}]*\}/g, (v) => (v[0] === "{" ? span("value", v) : v)));
    else if (number) html += span("number", safe);
    else if (keywords.has(text)) html += span("keyword", safe);
    else if (/^[A-Z]/.test(text)) html += span("type", safe);
    else html += safe;
  }
  return html + escape(line.slice(end));
}

export const highlight = (source, lang) =>
  source
    .split("\n")
    .map((line) => `<span class="line">${highlightLine(line, KEYWORDS[lang])}</span>`)
    .join("");

for (const code of document.querySelectorAll("code[data-lang]:not(.demo code)")) {
  code.innerHTML = highlight(code.textContent.trimEnd(), code.dataset.lang);
}
