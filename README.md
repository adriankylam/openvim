# OpenVim

An interactive Vim tutorial that runs in the browser: 24 hands-on lessons, a practice editor with a live command reference, and keystroke challenges.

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
| `_redirects`, `_headers` | Cloudflare Pages: old URLs redirect to `/`; hashed assets are cached forever |

## Working on it

Serve the folder with any static server, for example `python3 -m http.server`, and open http://localhost:8000.

After changing anything in `assets/`, give the files new content-hash names so browsers pick up the change:

```sh
node tools/rev.js        # renames assets/*.js|css and updates index.html
node tools/run-tests.js  # runs the engine tests
```

## Deploying

Cloudflare Pages deploys the repository root as it is. Build command: none. Output directory: `/`.

## Licence

MIT. See [LICENSE](LICENSE).
