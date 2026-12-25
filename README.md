# Sypo website

The introduction site for Sypo, a programming language for phone and computer apps.
Sypo is still being designed: there is no compiler, and the app on the home page is a JavaScript simulation.

The site is plain HTML, CSS and JavaScript. There is no framework, no build step and nothing to install.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Files

| Path | What it holds |
|---|---|
| `index.html` | Home: slogan, live demo, design goals |
| `learn.html` | Eight beginner lessons |
| `compare.html` | The counter app in Sypo and Rust |
| `roadmap.html` | The four stages and their status |
| `css/base.css` | Colours, fonts, layout, header, footer |
| `css/components.css` | Code sheets, tags, buttons |
| `css/pages.css` | Rules for one page only |
| `js/theme.js` | Light and dark mode |
| `js/highlight.js` | Syntax colours for Sypo and Rust |
| `js/demo.js` | The simulated app on the home page |
| `fonts/` | Lexend and JetBrains Mono, with their licences |

## Common changes

- **Colours:** edit the variables at the top of `css/base.css`.
- **A new Sypo keyword:** add it to `KEYWORDS` in `js/highlight.js`.
- **Code samples:** indent with tabs. One tab is one grid square.
- **Header or footer:** these are repeated in all four HTML files, so change each one.
- **Demo code:** if you change the sample in `index.html`, update `LINE_PARTS` in `js/demo.js`.

## Keep it honest

Mark anything that does not exist yet with `<span class="tag">`. Do not publish speed, size or user numbers without a real measurement.

The Rust sample on the compare page was checked with `cargo check` against `eframe` 0.38.1.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Set the framework preset to **Other**, leave the build command empty, and deploy.

After that, every push to the main branch updates the site.
