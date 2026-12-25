// A mistake in the user's code, with the place where it was found.
export class SypoError extends Error {
  constructor(message, { line, col }) {
    super(message);
    this.line = line;
    this.col = col;
  }
}
