# Vimbo

An interactive Vim tutorial that runs in the browser: 31 hands-on lessons (99 tasks), a practice editor with a live command reference, and 12 keystroke challenges. Formerly called OpenVim; the repository and address keep the old name.

Live at **https://openvim.adrianlam.com**.

Based on the original [OpenVim](https://github.com/egaga/openvim) by Henrik Huttunen (2011). This version is a full rewrite with a new Vim engine and design.

## How it's built

Plain HTML, CSS and JavaScript. No framework, no dependencies, no build step.

| File | What it is |
| --- | --- |
| `index.html` | The whole site: Tutorial, Practice and Challenges are routes (`#/lesson/3`, `#/practice`, `#/challenges`) |
| `assets/engine.*.js` | The Vim engine. A text model with no DOM code, so it runs in Node too |
| `assets/data.*.js` | Lessons, challenges and the command reference |
| `assets/app.*.js` | The UI: editor view, keyboard input (desktop, phone and IME), on-screen keyboard, pages |
| `assets/app.*.css` | Styles, light and dark themes |
| `assets/tests.*.js` | Engine tests, also runnable in the browser at `#/tests` |
| `shared/` | The shared mini-apps site bar, theme and `?` shortcuts dialog, copied from [mini-apps-shared](https://github.com/adriankylam/mini-apps-shared). Don't edit it here |
| `icons/` | Favicon set (the adrianlam.com dog with the Vimbo badge), made by mini-apps-shared's icon generator |
| `_redirects`, `_headers` | Cloudflare Pages: old URLs redirect to `/`; hashed and versioned assets are cached forever |

## Working on it

Serve the folder with any static server, for example `python3 -m http.server`, and open http://localhost:8000.

After changing anything in `assets/`, give the files new content-hash names so browsers pick up the change:

```sh
node tools/rev.js        # renames assets/*.js|css and updates index.html
node tools/run-tests.js  # runs the engine tests
node tools/check-lessons.js  # plays every lesson task and challenge through the engine
```

Internal names (`window.OpenVim`, the `openvim:v1` progress key) stay as they are, so nobody loses their progress.

## Deploying

Cloudflare Pages deploys the repository root as it is. Build command: none. Output directory: `/`.

## Licence

MIT. See [LICENSE](LICENSE).

## Tests on every push

`.github/workflows/test.yml` runs on every push: the app's own tests, if it has any, then `.github/smoke.mjs`, which opens the page in headless Chrome at desktop and phone sizes, in light and dark, and fails on any console error. To run it locally: `npm install --no-save playwright-core` and `node .github/smoke.mjs <static folder>` (set `CHROME_PATH` if Chrome isn't in the usual place).
