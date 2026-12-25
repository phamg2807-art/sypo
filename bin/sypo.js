#!/usr/bin/env node
// Command line: check a .sp file, or build it into one HTML file.
import { readFileSync, writeFileSync } from "node:fs";
import { compile } from "../compiler/index.js";
import { toHtml } from "../compiler/html.js";

const [command, file, output] = process.argv.slice(2);

if (!["check", "build"].includes(command) || !file?.endsWith(".sp")) {
  console.error("Usage:\n  sypo check app.sp\n  sypo build app.sp [app.html]");
  process.exit(2);
}

let source;
try {
  source = readFileSync(file, "utf8");
} catch {
  console.error(`Cannot read ${file}.`);
  process.exit(2);
}

const result = compile(source);
for (const { line, col, message } of result.errors) console.error(`${file}:${line}:${col}  ${message}`);
if (result.errors.length) process.exit(1);

if (command === "check") {
  console.log(`${file}: no mistakes found.`);
} else {
  const target = output ?? file.replace(/\.sp$/, ".html");
  writeFileSync(target, toHtml(result));
  console.log(`Built ${target}. Open it in a browser.`);
}
