import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { compile } from "../compiler/index.js";
import { toHtml } from "../compiler/html.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// Runs a compiled app without a browser. draw() returns what is on screen,
// and tap(label) presses a button.
function run(source) {
  const { js, errors } = compile(source);
  assert.deepEqual(errors.map((e) => `${e.line}:${e.col} ${e.message}`), []);
  let shown, buttons;
  const ui = {
    text: String,
    divide: (a, b) => a / b,
    show: (value) => shown.push(String(value)),
    button: (label, action) => { buttons[label] = action; },
  };
  const screen = new Function("ui", js)(ui);
  const draw = () => { shown = []; buttons = {}; screen(); return shown; };
  const tap = (label) => { draw(); buttons[label](); return draw(); };
  return { draw, tap };
}

const screen = (body, remembers = "") => `app "T"\n${remembers}\nscreen {\n${body}\n}`;
const show = (code, remembers) => run(screen(`show ${code}`, remembers)).draw()[0];

function fails(source, pattern, line) {
  const { js, errors } = compile(source);
  assert.equal(js, null);
  assert.equal(errors.length, 1, errors.map((e) => e.message).join("\n"));
  assert.match(errors[0].message, pattern);
  if (line) assert.equal(errors[0].line, line);
}

test("counter counts", () => {
  const app = run(read("../examples/lesson-4.sp"));
  assert.deepEqual(app.draw(), ["Taps so far: 0"]);
  assert.deepEqual(app.tap("Tap here"), ["Taps so far: 1"]);
  assert.deepEqual(app.tap("Tap here"), ["Taps so far: 2"]);
});

test("every example compiles", () => {
  for (const file of readdirSync(new URL("../examples", import.meta.url))) run(read(`../examples/${file}`)).draw();
});

test("every complete app on the website compiles", () => {
  let found = 0;
  for (const page of ["index", "learn", "compare", "play"]) {
    for (const [, code] of read(`../${page}.html`).matchAll(/<(?:code data-lang="sypo"|textarea)[^>]*>(app [^<]*)</g)) {
      run(code.replaceAll("&gt;", ">").replaceAll("&lt;", "<").replaceAll("&amp;", "&")).draw();
      found += 1;
    }
  }
  assert.ok(found >= 10, `only found ${found}`);
});

test("choices, lists and missing values", () => {
  const exam = run(read("../examples/lesson-6.sp"));
  assert.deepEqual(exam.draw(), ["Score: 3", "Try again"]);
  exam.tap("Add a point");
  assert.deepEqual(exam.tap("Add a point"), ["Score: 5", "You passed"]);
  assert.deepEqual(run(read("../examples/lesson-7.sp")).draw(), ["Study Maths", "Study Physics", "Study English"]);
  const greeting = run(read("../examples/lesson-8.sp"));
  assert.deepEqual(greeting.draw(), ["Hi there"]);
  assert.deepEqual(greeting.tap("Use a nickname"), ["Hi, Bi"]);
  assert.deepEqual(greeting.tap("Forget it"), ["Hi there"]);
});

test("else if, on the same line or the next", () => {
  const source = (n) => screen(`if n > 5 {\nshow "big"\n} else if n > 2 {\nshow "medium"\n}\nelse {\nshow "small"\n}`, `remember n = ${n}`);
  assert.deepEqual([9, 3, 1].map((n) => run(source(n)).draw()[0]), ["big", "medium", "small"]);
});

test("arithmetic and logic follow the usual order", () => {
  assert.equal(show("2 + 3 * 4"), "14");
  assert.equal(show("(2 + 3) * 4"), "20");
  assert.equal(show("10 - 3 - 2"), "5");
  assert.equal(show("7 / 2"), "3.5");
  assert.equal(show("5 - -3"), "8");
  assert.equal(show("- -3"), "3");
  assert.equal(show("not 1 > 2 and 3 == 3"), "true");
  assert.equal(show("true or false and false"), "true");
  assert.equal(show("(1 + 2) * (3 + 4)"), "21");
});

test("text: expressions, escapes and other alphabets", () => {
  assert.equal(show('"{a + 1} and {a * 2}"', "remember a = 3"), "4 and 6");
  assert.equal(show(String.raw`"say \"hi\" \{x\} \\"`), 'say "hi" {x} \\');
  assert.equal(show('"Xin chào {tên}"', 'remember tên = "Huế"'), "Xin chào Huế");
  assert.equal(show('""'), "");
});

test("JavaScript words are safe as names", () => {
  assert.equal(show('"{class}{ui}{constructor}{__proto__}"', "remember class = 1\nremember ui = 2\nremember constructor = 3\nremember __proto__ = 4"), "1234");
});

test("lists can hold values that may be missing", () => {
  const source = screen('for item in items {\nif item has x {\nshow x\n} else {\nshow "-"\n}\n}', 'remember items: List of maybe Text = ["a", nothing]');
  assert.deepEqual(run(source).draw(), ["a", "-"]);
});

test("type mistakes are explained", () => {
  const age = "remember age = 17";
  fails(screen('button "x" {\nage = "seventeen"\n}', age), /age holds Number.*Text/, 5);
  fails(screen("show agee", age), /does not know the name agee/, 4);
  fails(screen('show "a" + "b"'), /To join text/);
  fails(screen("show nick", "remember nick: maybe Text = nothing"), /may be missing/);
  fails(screen('if nick == "a" {\n}', "remember nick: maybe Text = nothing"), /use has/);
  fails(screen("if age {\n}", age), /true or false/);
  fails(screen("if age has x {\n}", age), /always Number/);
  fails(screen("for x in age {\n}", age), /needs a list/);
  fails(screen("show [1]"), /cannot be shown/);
  fails(screen('show "x"', 'remember a = [1, "b"]'), /holds Number/, 2);
  fails(screen('show "x"', "remember a = nothing"), /cannot work out the type/, 2);
  fails(screen('show "x"', "remember a = []"), /List of Text/, 2);
  fails(screen('show "x"', "remember a: Text = 1"), /first value is Number/, 2);
});

test("code in the wrong place is explained", () => {
  fails(screen("age = 1", "remember age = 0"), /inside a button/);
  fails(screen('button "x" {\nshow "y"\n}'), /belongs in the screen/);
  fails(screen("for x in [1] {\nbutton \"b\" {\nx = 2\n}\n}"), /cannot be changed/);
  fails(screen("remember x = 1"), /above the screen/);
  fails(screen('show "x"', "remember a = 1\nremember a = 2"), /already used/, 3);
});

test("syntax mistakes are explained", () => {
  fails("", /Start with the name/);
  fails('app "A"', /needs a screen/);
  fails('app "A"\nscreen {\nshow "x"', /closing }/, 2);
  fails('app "A"\nscreen {\nshow "x\n}', /closing "/, 3);
  fails(screen('show "{a"'), /closing }/);
  fails(screen('show "{}"'), /name between/);
  fails(screen('show "a" show "b"'), /line to end/);
  fails(screen("show 1 < 2 < 3"), /two values at a time/);
  fails(screen('show "x"', "remember show = 1"), /Sypo word/, 2);
  fails(screen("show 1 ; 2"), /character ;/);
});

test("several type mistakes are reported in order", () => {
  const { errors } = compile(screen("show a\nshow b"));
  assert.deepEqual(errors.map((e) => e.line), [4, 5]);
});

test("exported page cannot be broken by text in the app", () => {
  const html = toHtml(compile('app "</title><b>"\nscreen {\nshow "</script><b>"\n}'));
  assert.equal(html.match(/<\/script>/g).length, 1);
  assert.ok(!html.includes("<b>"));
});
