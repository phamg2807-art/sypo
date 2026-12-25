// Wraps a compiled app in one HTML file that opens in any browser.
import { startApp } from "./runtime.js";

const escape = (text) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

const STYLE = `
:root { color-scheme: light dark; }
body { max-width: 30rem; margin: 0 auto; padding: 1.5rem; font: 1.125rem/1.5 system-ui, sans-serif; }
h1 { font-size: 1.25rem; text-align: center; }
main { display: grid; gap: 1rem; justify-items: center; }
p { margin: 0; overflow-wrap: anywhere; white-space: pre-line; }
button { min-height: 48px; padding: 0 1.5rem; border: 0; border-radius: 6px; background: #5b2a9d; color: #fff; font: inherit; }
`;

export function toHtml({ name, js }) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(name)}</title>
<style>${STYLE}</style>
</head>
<body>
<h1>${escape(name)}</h1>
<main></main>
<script>
${startApp}

startApp(document.querySelector("main"), (ui) => {
${js}});
</script>
</body>
</html>
`;
}
