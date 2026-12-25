# Sypo

Sypo is a small programming language for phone and computer apps. This repository holds its early compiler and its website: <https://sypo.vercel.app>

```
app "Counter"
remember count = 0
screen {
    show "Taps so far: {count}"
    button "Tap here" {
        count = count + 1
    }
}
```

Sypo is an experiment. It works for small apps, and the language will still change.

## Try it

The easiest way is the [playground](https://sypo.vercel.app/play.html). On your own computer you need [Node.js](https://nodejs.org) 20 or newer, and nothing else:

```sh
node bin/sypo.js check examples/lesson-4.sp            # look for mistakes
node bin/sypo.js build examples/lesson-4.sp app.html   # make a page you can open
```

## The language today

| Feature | Example |
|---|---|
| App name | `app "Counter"` |
| Stored value | `remember count = 0` |
| Written type | `remember name: Text = "Linh"` |
| Types | `Number`, `Text`, `Truth`, `List of Text`, `maybe Text` |
| Text on screen | `show "Hi, {name}"` |
| Button | `button "Add" { count = count + 1 }` |
| Choice | `if count > 5 { } else if count > 2 { } else { }` |
| Loop | `for item in items { }` |
| Missing value | `nothing`, checked with `if nickname has name { }` |
| Operators | `+ - * /`, `== != < > <= >=`, `and or not` |
| Comment | `// like this` |

Each statement goes on its own line. `remember` goes above the screen, and values change only inside a button.

Not possible yet: typing into an app, changing the items in a list, functions, more than one screen, and installable apps.

## How the compiler works

| Step | File | Job |
|---|---|---|
| 1 | `compiler/lexer.js` | Split the source into tokens |
| 2 | `compiler/parser.js` | Build a tree and report syntax mistakes |
| 3 | `compiler/checker.js` | Check names and types |
| 4 | `compiler/generator.js` | Write JavaScript |

`compiler/index.js` joins the steps. `compiler/runtime.js` runs the result in a page, and `compiler/html.js` wraps it in one HTML file. The website and `bin/sypo.js` use the same compiler.

Run the tests with `npm test`. They also compile every example and every complete app shown on the website.

## Website

Plain HTML, CSS and JavaScript with no framework and no build step. To run it locally:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening the HTML files directly does not work, because browsers block modules there.

| Path | What it holds |
|---|---|
| `index.html`, `learn.html`, `play.html`, `compare.html`, `roadmap.html` | The five pages |
| `css/base.css` | Colours, fonts, layout, header, footer |
| `css/components.css` | Code sheets, tags, buttons |
| `css/pages.css` | Rules for one page only |
| `js/theme.js` | Light and dark mode |
| `js/highlight.js` | Syntax colours |
| `js/demo.js` | The app on the home page |
| `js/play.js` | The playground |
| `examples/` | The lesson apps, also used by the playground |
| `fonts/` | Lexend and JetBrains Mono, with their licences |

- The header and footer are repeated in every HTML file, so change each one.
- If you change the sample in `index.html`, update `LINE_PARTS` in `js/demo.js`.
- Mark unfinished features with `<span class="tag">`. Do not publish speed, size or user numbers without a real measurement.
- The Rust sample was checked with `cargo check` against `eframe` 0.38.1.

Vercel deploys every push to `main`. The framework preset is **Other**, with no build command.
