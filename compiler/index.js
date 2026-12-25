// compile(source) returns { name, js, errors }.
// When there are errors, js is null.
import { SypoError } from "./error.js";
import { parse } from "./parser.js";
import { check } from "./checker.js";
import { generate } from "./generator.js";

export function compile(source) {
  try {
    const app = parse(source.replace(/\r\n?/g, "\n"));
    const errors = check(app);
    return { name: app.name, js: errors.length ? null : generate(app), errors };
  } catch (error) {
    if (!(error instanceof SypoError)) throw error;
    return { name: null, js: null, errors: [error] };
  }
}
