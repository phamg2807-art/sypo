// Runs a compiled app inside an element. This function is also copied as text
// into exported pages (see html.js), so it must not use anything outside itself.
export function startApp(root, program) {
  let drawScreen;
  let position = 0;

  // Reuses the element already at this position, which keeps keyboard focus.
  function place(tag) {
    const old = root.children[position];
    position += 1;
    if (old?.localName === tag) return old;
    const el = document.createElement(tag);
    if (old) old.replaceWith(el);
    else root.append(el);
    return el;
  }

  // Runs a step, then draws. A mistake such as dividing by 0 is shown in the app.
  function run(step) {
    try {
      step();
      position = 0;
      drawScreen();
    } catch (error) {
      position = 0;
      const message = place("p");
      message.setAttribute("role", "alert");
      message.textContent = `The app stopped: ${error.message}`;
    }
    while (root.children.length > position) root.lastElementChild.remove();
  }

  const ui = {
    // Hides tiny rounding errors, so 0.1 + 0.2 shows as 0.3.
    text: (value) => String(typeof value === "number" ? Number(value.toPrecision(12)) : value),
    divide(a, b) {
      if (b === 0) throw new Error("a number cannot be divided by 0.");
      return a / b;
    },
    show(value) {
      const el = place("p");
      el.removeAttribute("role");
      el.textContent = ui.text(value);
    },
    button(label, action) {
      const el = place("button");
      el.type = "button";
      el.textContent = ui.text(label);
      el.onclick = () => run(action);
    },
  };

  root.replaceChildren();
  run(() => { drawScreen = program(ui); });
}
