// Step 4: write JavaScript. The result is the body of a function that receives
// `ui` (see runtime.js) and returns a function that draws the screen.
// Sypo names get a $ in front, so they never clash with JavaScript words.

const OPERATORS = { and: "&&", or: "||", "==": "===", "!=": "!==" };

// "<" is escaped so the code can sit inside a <script> tag.
const quote = (text) => JSON.stringify(text).replace(/</g, "\\u003c");

function expression(node) {
  switch (node.kind) {
    case "number":
    case "truth": return String(node.value);
    case "nothing": return "null";
    case "name": return `$${node.name}`;
    case "list": return `[${node.items.map(expression).join(", ")}]`;
    case "text":
      return node.parts.length === 0 ? '""'
        : node.parts.map((part) => (typeof part === "string" ? quote(part) : `ui.text(${expression(part)})`)).join(" + ");
    case "unary": return `(${node.op === "not" ? "!" : "- "}${expression(node.value)})`;
    case "binary": {
      const [left, right] = [expression(node.left), expression(node.right)];
      if (node.op === "/") return `ui.divide(${left}, ${right})`;
      return `(${left} ${OPERATORS[node.op] ?? node.op} ${right})`;
    }
  }
}

// Removes the outer brackets where they are not needed.
const top = (node) => {
  const code = expression(node);
  return node.kind === "binary" && node.op !== "/" ? code.slice(1, -1) : code;
};

function block(body, indent) {
  const inner = `${indent}  `;
  return `{\n${body.map((node) => inner + statement(node, inner) + "\n").join("")}${indent}}`;
}

function statement(node, indent) {
  switch (node.kind) {
    case "show": return `ui.show(${top(node.value)});`;
    case "button": return `ui.button(${top(node.label)}, () => ${block(node.body, indent)});`;
    case "assign": return `$${node.name} = ${top(node.value)};`;
    case "for": return `for (const $${node.name} of ${expression(node.list)}) ${block(node.body, indent)}`;
    case "if": {
      const otherwise = node.otherwise.length ? ` else ${block(node.otherwise, indent)}` : "";
      if (!node.bind) return `if (${top(node.condition)}) ${block(node.body, indent)}${otherwise}`;
      const value = expression(node.condition);
      const bound = block(node.body, indent).replace("{\n", () => `{\n${indent}  const $${node.bind} = ${value};\n`);
      return `if (${value} !== null) ${bound}${otherwise}`;
    }
  }
}

export function generate(app) {
  const remembers = app.remembers.map((node) => `let $${node.name} = ${top(node.value)};\n`).join("");
  return `${remembers}\nreturn () => ${block(app.screen, "")};\n`.trimStart();
}
