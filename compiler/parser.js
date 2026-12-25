// Step 2: turn tokens into a tree that describes the app.
import { SypoError } from "./error.js";
import { tokenize } from "./lexer.js";

// Operators from loosest to tightest.
const COMPARE = ["==", "!=", "<", ">", "<=", ">="];

export function parse(source) {
  return new Parser(tokenize(source)).app();
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  // Token helpers

  get token() { return this.tokens[this.pos]; }

  is(value) {
    const { type } = this.token;
    return (type === "keyword" || type === "symbol") && this.token.value === value;
  }

  take(value) {
    if (!this.is(value)) return null;
    return this.tokens[this.pos++];
  }

  expect(value, message) {
    return this.take(value) ?? this.fail(message);
  }

  expectName(message) {
    if (this.token.type === "name") return this.tokens[this.pos++];
    if (this.token.type === "keyword") {
      this.fail(`${this.token.value} is a Sypo word, so it cannot be used as a name.`);
    }
    return this.fail(message);
  }

  fail(message, at = this.token) {
    throw new SypoError(message, at);
  }

  skipNewlines() {
    while (this.token.type === "newline") this.pos += 1;
  }

  endOfStatement() {
    const { type } = this.token;
    if (type === "newline" || type === "end" || this.is("}")) return;
    this.fail("Sypo expected the line to end here.");
  }

  // App structure

  app() {
    this.skipNewlines();
    this.expect("app", 'Start with the name of your app, for example: app "My app"');
    const title = this.token;
    if (title.type !== "text" || title.value.some((part) => typeof part !== "string")) {
      this.fail('The app needs a plain name in quotes, for example: app "My app"');
    }
    this.pos += 1;
    this.endOfStatement();

    const app = { name: title.value.join(""), remembers: [], screen: null };
    for (this.skipNewlines(); this.token.type !== "end"; this.skipNewlines()) {
      if (this.is("remember")) {
        app.remembers.push(this.remember());
      } else if (this.is("screen")) {
        if (app.screen) this.fail("An app can only have one screen for now.");
        this.pos += 1;
        app.screen = this.block();
      } else if (this.is("}")) {
        this.fail("This } has no matching {.");
      } else {
        this.fail("Outside the screen you can only use remember. Put this inside screen { }.");
      }
      this.endOfStatement();
    }
    if (!app.screen) this.fail("Your app needs a screen { } to show something.");
    return app;
  }

  remember() {
    const at = this.take("remember");
    const { value: name } = this.expectName("Give the value a name, for example: remember count = 0");
    const type = this.take(":") ? this.type() : null;
    this.expect("=", `Give ${name} a first value, for example: remember ${name} = 0`);
    return { name, type, value: this.expression(), line: at.line, col: at.col };
  }

  type() {
    const at = this.token;
    if (this.take("maybe")) {
      const of = this.type();
      if (of.kind === "maybe") this.fail("Write maybe only once.", at);
      return { kind: "maybe", of };
    }
    const { value } = this.expectName("Write a type here, such as Number or Text.");
    if (value === "Number" || value === "Text" || value === "Truth") return { kind: value };
    if (value === "List") {
      if (this.token.type !== "name" || this.token.value !== "of") {
        this.fail("Say what the list holds, for example: List of Text");
      }
      this.pos += 1;
      return { kind: "List", of: this.type() };
    }
    return this.fail(`Sypo has no type called ${value}. Use Number, Text, Truth or List of …`, at);
  }

  // Statements

  block() {
    const open = this.expect("{", "Sypo expected a { here.");
    const body = [];
    for (this.skipNewlines(); !this.is("}"); this.skipNewlines()) {
      if (this.token.type === "end") this.fail("This { needs a closing }.", open);
      body.push(this.statement());
      this.endOfStatement();
    }
    this.pos += 1;
    return body;
  }

  statement() {
    const { line, col } = this.token;
    const at = { line, col };
    if (this.take("show")) return { kind: "show", value: this.expression(), ...at };
    if (this.take("button")) {
      return { kind: "button", label: this.expression(), body: this.block(), ...at };
    }
    if (this.is("if")) return this.ifStatement();
    if (this.take("for")) {
      const { value: name } = this.expectName("Name each item, for example: for item in items { }");
      this.expect("in", "Sypo expected in here, for example: for item in items { }");
      return { kind: "for", name, list: this.expression(), body: this.block(), ...at };
    }
    if (this.is("remember")) this.fail("Move remember above the screen, so the app keeps the value.");
    const { value: name } = this.expectName("Sypo expected show, button, if, for or a name here.");
    this.expect("=", `Sypo does not know what to do with ${name} here. To change it, write ${name} = …`);
    return { kind: "assign", name, value: this.expression(), ...at };
  }

  ifStatement() {
    const { line, col } = this.take("if");
    const node = { kind: "if", condition: this.expression(), bind: null, otherwise: [], line, col };
    if (this.take("has")) {
      node.bind = this.expectName("Name the value, for example: if nickname has name { }").value;
    }
    node.body = this.block();
    // else may also start on the next line.
    const before = this.pos;
    this.skipNewlines();
    if (this.take("else")) {
      node.otherwise = this.is("if") ? [this.ifStatement()] : this.block();
    } else {
      this.pos = before;
    }
    return node;
  }

  // Expressions

  expression() { return this.binary(["or"], () => this.and()); }
  and() { return this.binary(["and"], () => this.not()); }

  not() {
    const at = this.take("not");
    return at ? { kind: "unary", op: "not", value: this.not(), line: at.line, col: at.col } : this.compare();
  }

  compare() {
    const node = this.binary(COMPARE, () => this.sum(), 1);
    if (COMPARE.some((op) => this.is(op))) this.fail("Compare two values at a time. Join comparisons with and.");
    return node;
  }

  sum() { return this.binary(["+", "-"], () => this.product()); }
  product() { return this.binary(["*", "/"], () => this.negative()); }

  negative() {
    const at = this.take("-");
    return at ? { kind: "unary", op: "-", value: this.negative(), line: at.line, col: at.col } : this.primary();
  }

  binary(ops, next, limit = Infinity) {
    let left = next();
    for (let n = 0; n < limit; n += 1) {
      const op = ops.map((value) => this.take(value)).find(Boolean);
      if (!op) break;
      left = { kind: "binary", op: op.value, left, right: next(), line: op.line, col: op.col };
    }
    return left;
  }

  primary() {
    const { type, value, line, col } = this.token;
    const at = { line, col };
    if (type === "number") return this.pos++, { kind: "number", value, ...at };
    if (type === "name") return this.pos++, { kind: "name", name: value, ...at };
    if (type === "text") {
      this.pos += 1;
      return { kind: "text", parts: value.map((part) => this.textPart(part)), ...at };
    }
    if (this.take("true")) return { kind: "truth", value: true, ...at };
    if (this.take("false")) return { kind: "truth", value: false, ...at };
    if (this.take("nothing")) return { kind: "nothing", ...at };
    if (this.take("(")) {
      const inner = this.expression();
      this.expect(")", "Sypo expected a ) here.");
      return inner;
    }
    if (this.take("[")) {
      const items = [];
      while (!this.is("]")) {
        items.push(this.expression());
        if (!this.take(",")) break;
      }
      this.expect("]", "Sypo expected a , or ] in this list.");
      return { kind: "list", items, ...at };
    }
    return this.fail("Sypo expected a value here, such as a number, a text in quotes or a name.");
  }

  textPart(part) {
    if (typeof part === "string") return part;
    const inner = new Parser(part.tokens);
    if (inner.token.type === "end") this.fail("Write a name between { and }.", part);
    const value = inner.expression();
    if (inner.token.type !== "end") inner.fail("Sypo expected a } here.");
    return value;
  }
}
