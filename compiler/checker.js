// Step 3: check names and types. Collects every mistake it finds.
// A type is { kind, of? }. null means "unknown because of an earlier mistake",
// and is accepted everywhere so that one mistake is reported once.
import { SypoError } from "./error.js";

const NUMBER = { kind: "Number" };
const TEXT = { kind: "Text" };
const TRUTH = { kind: "Truth" };
const NOTHING = { kind: "nothing" };

const SIMPLE = new Set(["Number", "Text", "Truth"]);

function describe(type) {
  if (type.kind === "List") return type.of ? `List of ${describe(type.of)}` : "empty list";
  if (type.kind === "maybe") return `maybe ${describe(type.of)}`;
  return type.kind;
}

function fits(from, to) {
  if (!from || !to) return true;
  if (to.kind === "maybe") {
    return from.kind === "nothing" || fits(from.kind === "maybe" ? from.of : from, to.of);
  }
  if (from.kind !== to.kind) return false;
  return from.kind !== "List" || fits(from.of, to.of);
}

// "nothing" and "[]" alone do not say what they could hold.
const isComplete = (type) =>
  !type || (type.kind !== "nothing" && (type.kind !== "List" || (type.of !== null && isComplete(type.of))));

export function check(app) {
  const errors = [];
  const scopes = [new Map()]; // name -> { type, fixed }
  const report = (message, at) => { errors.push(new SypoError(message, at)); return null; };
  const find = (name) => scopes.findLast((scope) => scope.has(name))?.get(name);

  function declare(name, type, fixed, at) {
    if (find(name)) report(`The name ${name} is already used. Choose another one.`, at);
    scopes.at(-1).set(name, { type, fixed });
  }

  function expect(node, wanted, message) {
    const type = typeOf(node, wanted);
    if (!fits(type, wanted)) report(message(describe(type)), node);
  }

  function expectShowable(node) {
    const type = typeOf(node);
    if (!type || SIMPLE.has(type.kind)) return;
    if (type.kind === "List") report("A list cannot be shown directly. Use for to show each item.", node);
    else report("This value may be missing. Check it first, for example: if value has name { }", node);
  }

  function typeOf(node, wanted) {
    switch (node.kind) {
      case "number": return NUMBER;
      case "truth": return TRUTH;
      case "nothing": return NOTHING;
      case "text":
        for (const part of node.parts) if (typeof part !== "string") expectShowable(part);
        return TEXT;
      case "name": {
        const found = find(node.name);
        return found ? found.type : report(`Sypo does not know the name ${node.name}. Check the spelling, or add: remember ${node.name} = …`, node);
      }
      case "list": return listType(node, wanted);
      case "unary": {
        const type = node.op === "not" ? TRUTH : NUMBER;
        expect(node.value, type, (got) => `${node.op} needs a ${type.kind}, but this is ${got}.`);
        return type;
      }
      case "binary": return binaryType(node);
    }
  }

  function listType(node, wanted) {
    const target = wanted?.kind === "maybe" ? wanted.of : wanted;
    let item = target?.kind === "List" ? target.of : null;
    for (const child of node.items) {
      if (item) expect(child, item, (got) => `This list holds ${describe(item)}, but this item is ${got}.`);
      else item = typeOf(child);
    }
    return { kind: "List", of: item };
  }

  function binaryType({ op, left, right, line, col }) {
    if (op === "and" || op === "or") {
      for (const side of [left, right]) expect(side, TRUTH, (got) => `${op} needs a Truth on each side, but this is ${got}.`);
      return TRUTH;
    }
    const a = typeOf(left);
    const b = typeOf(right);
    const equality = op === "==" || op === "!=";
    const result = equality || /[<>]/.test(op) ? TRUTH : NUMBER;
    if (!a || !b) return result;
    if (equality) {
      if (a.kind === "nothing" || b.kind === "nothing" || a.kind === "maybe" || b.kind === "maybe") {
        report("To check for a missing value, use has, for example: if nickname has name { }", { line, col });
      } else if (a.kind !== b.kind) {
        report(`${describe(a)} and ${describe(b)} cannot be compared.`, { line, col });
      } else if (!SIMPLE.has(a.kind)) {
        report("Lists cannot be compared yet.", { line, col });
      }
    } else if (a.kind !== "Number" || b.kind !== "Number") {
      const tip = op === "+" && (a.kind === "Text" || b.kind === "Text") ? ' To join text, put names inside quotes: "{first} {second}"' : "";
      report(`${op} works with two Numbers, but this is ${describe(a)} ${op} ${describe(b)}.${tip}`, { line, col });
    }
    return result;
  }

  // place is "screen" (describes what to show) or "button" (runs on a tap).
  function block(body, place, names = []) {
    scopes.push(new Map());
    for (const [name, type, at] of names) declare(name, type, true, at);
    for (const node of body) statement(node, place);
    scopes.pop();
  }

  function statement(node, place) {
    switch (node.kind) {
      case "show":
      case "button":
        if (place === "button") {
          report(`${node.kind} belongs in the screen. Inside a button you can only change values.`, node);
        }
        expectShowable(node.kind === "show" ? node.value : node.label);
        if (node.kind === "button") block(node.body, "button");
        break;
      case "assign": assign(node, place); break;
      case "for": {
        const list = typeOf(node.list);
        if (list && list.kind !== "List") report(`for needs a list, but this is ${describe(list)}.`, node.list);
        block(node.body, place, [[node.name, list?.of ?? null, node]]);
        break;
      }
      case "if": {
        const names = [];
        if (node.bind) {
          const type = typeOf(node.condition);
          if (type && type.kind !== "maybe") report(`has checks a value that may be missing, but this is always ${describe(type)}.`, node.condition);
          names.push([node.bind, type?.of ?? null, node]);
        } else {
          expect(node.condition, TRUTH, (got) =>
            got.startsWith("maybe") ? "This value may be missing. Check it with has, for example: if nickname has name { }"
              : `if needs something that is true or false, but this is ${got}.`);
        }
        block(node.body, place, names);
        block(node.otherwise, place);
      }
    }
  }

  function assign(node, place) {
    const target = find(node.name);
    if (place === "screen") report("The screen only shows values. Change them inside a button.", node);
    if (!target) {
      typeOf(node.value);
      report(`Sypo does not know the name ${node.name}. Add this above the screen: remember ${node.name} = …`, node);
    } else if (target.fixed) {
      report(`${node.name} cannot be changed. Only values made with remember can.`, node);
    } else {
      expect(node.value, target.type, (got) => `${node.name} holds ${describe(target.type)}, so it cannot become ${got}.`);
    }
  }

  for (const node of app.remembers) {
    let type = node.type;
    if (type) {
      expect(node.value, type, (got) => `${node.name} is ${describe(node.type)}, but its first value is ${got}.`);
    } else {
      type = typeOf(node.value);
      if (!isComplete(type)) {
        type = report(`Sypo cannot work out the type of ${node.name}. Write it, for example: remember ${node.name}: ${type.kind === "List" ? "List of Text = []" : "maybe Text = nothing"}`, node);
      }
    }
    declare(node.name, type, false, node);
  }
  block(app.screen, "screen");
  return errors.sort((a, b) => a.line - b.line || a.col - b.col);
}
