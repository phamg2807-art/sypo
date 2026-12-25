// Step 1: split source text into tokens.
// A token is { type, value, line, col }. Types: name, keyword, number, text,
// symbol, newline, end. A text token's value is a list of parts, where each
// part is a plain string or { tokens } for the code inside { }.
import { SypoError } from "./error.js";

export const KEYWORDS = new Set(
  ("app remember screen show button if else for in has maybe nothing " +
    "true false and or not").split(" "),
);

const NUMBER = /\d+(\.\d+)?/y;
const NAME = /[\p{ID_Start}_]\p{ID_Continue}*/uy;
const SYMBOL = /==|!=|<=|>=|[{}()[\],:=<>+\-*/]/y;
const ESCAPES = { n: "\n", '"': '"', "\\": "\\", "{": "{", "}": "}" };

export function tokenize(source, line = 1, col = 1) {
  const tokens = [];
  let i = 0;
  let depth = 0; // inside ( ) or [ ], line breaks do not end a statement

  const here = () => ({ line, col });
  const advance = (text) => { i += text.length; col += text.length; };
  const match = (pattern) => {
    pattern.lastIndex = i;
    return pattern.exec(source)?.[0];
  };
  const push = (type, value, at) => tokens.push({ type, value, ...at });

  function readText() {
    const start = here();
    const parts = [];
    let plain = "";
    advance('"');
    while (source[i] !== '"') {
      const c = source[i];
      if (c === undefined || c === "\n") {
        throw new SypoError('This text needs a closing " on the same line.', start);
      }
      if (c === "\\") {
        const escaped = ESCAPES[source[i + 1]];
        if (escaped === undefined) {
          throw new SypoError('After \\ you can only write n, ", \\, { or }.', here());
        }
        plain += escaped;
        advance("\\n");
      } else if (c === "{") {
        const end = source.slice(i).search(/[}"\n]|$/) + i;
        if (source[end] !== "}") {
          throw new SypoError("This { needs a closing } inside the text. To show a real {, write \\{.", here());
        }
        parts.push(plain, { tokens: tokenize(source.slice(i + 1, end), line, col + 1), line, col });
        plain = "";
        advance(source.slice(i, end + 1));
      } else {
        plain += c;
        advance(c);
      }
    }
    advance('"');
    parts.push(plain);
    push("text", parts.filter((part) => part !== ""), start);
  }

  while (i < source.length) {
    const c = source[i];
    const at = here();
    let text;
    if (c === "\n") {
      if (depth === 0) push("newline", "\n", at);
      i += 1;
      line += 1;
      col = 1;
    } else if (/\s/.test(c)) {
      advance(c);
    } else if (source.startsWith("//", i)) {
      advance(source.slice(i).split("\n", 1)[0]);
    } else if (c === '"') {
      readText();
    } else if ((text = match(NUMBER))) {
      push("number", Number(text), at);
      advance(text);
    } else if ((text = match(NAME))) {
      push(KEYWORDS.has(text) ? "keyword" : "name", text.normalize("NFC"), at);
      advance(text);
    } else if ((text = match(SYMBOL))) {
      if (text === "(" || text === "[") depth += 1;
      if (text === ")" || text === "]") depth = Math.max(0, depth - 1);
      push("symbol", text, at);
      advance(text);
    } else {
      throw new SypoError(`Sypo does not understand the character ${c}`, at);
    }
  }
  push("end", "", here());
  return tokens;
}
