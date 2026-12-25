// Colours every <code data-lang="sypo|rust"> block and wraps each line in
// <span class="line">. To support new syntax, add the word to KEYWORDS.
(() => {
  const KEYWORDS = {
    sypo: "app remember screen show button if else for in has maybe nothing",
    rust: "use struct impl for fn mut self if let pub crate",
  };
  const TOKEN = /(\/\/.*)|("(?:\\.|[^"\\])*")|(\b\d+\b)|([A-Za-z_]\w*!?)/g;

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
      else if (string) html += span("string", safe.replace(/\{\w*\}/g, (v) => span("value", v)));
      else if (number) html += span("number", safe);
      else if (keywords.has(text)) html += span("keyword", safe);
      else if (/^[A-Z]/.test(text)) html += span("type", safe);
      else html += safe;
    }
    return html + escape(line.slice(end));
  }

  for (const code of document.querySelectorAll("code[data-lang]")) {
    const keywords = new Set(KEYWORDS[code.dataset.lang].split(" "));
    code.innerHTML = code.textContent
      .trimEnd()
      .split("\n")
      .map((line) => `<span class="line">${highlightLine(line, keywords)}</span>`)
      .join("");
  }
})();
