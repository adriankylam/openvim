# Tricks

Interactive tutorials for plain-text skills that run in the browser.

- **Vim**: 31 hands-on lessons (99 tasks), a practice editor with a live command reference, and 12 keystroke challenges.
- **Markdown**: 18 lessons (50 tasks) with a live preview, a playground and a cheat sheet. It follows CommonMark plus GitHub's tables, task lists and strikethrough.
- **Regex**: 16 lessons (43 tasks) from literal text to lookarounds and backreferences, a live tester and a cheat sheet.
- **Shell**: 14 lessons (42 tasks) in a pretend terminal with a live file tree: moving around, files, redirection, wildcards, grep, pipes, find and chaining. Plus a free terminal and a cheat sheet.
- **Git**: 14 lessons (35 tasks) in the same terminal with a live commit graph: init, staging, commits, history, diffs, undoing, branches, merging, conflicts, `.gitignore`, stash, push and pull. Plus a sandbox and a cheat sheet.
- **YAML & JSON**: 13 lessons (38 tasks) where you see what your YAML means as JSON while you type: types, quoting, lists, nesting, flow style, multi-line text, comments, anchors, JSON's rules and real config files. Plus a two-way converter and a cheat sheet.

The course menu in the header moves between courses, and `#/home` lists them all. Add `?solo` to show one course on its own, without the site bar, logo or course menu: `/?solo#/regex`. Progress for each is saved in the browser. Formerly Caret, Vimbo and, before that, OpenVim; the repository and address keep the old name for now.

Live at **https://openvim.adrianlam.com**. It deploys as the Worker `tricks` (Workers static assets, `wrangler.jsonc`); `.assetsignore` keeps the tools, tests and docs off the site.

Based on the original [OpenVim](https://github.com/egaga/openvim) by Henrik Huttunen (2011). This version is a full rewrite with a new Vim engine and design.

## How it's built

Plain HTML, CSS and JavaScript. No framework, no dependencies, no build step.

| File | What it is |
| --- | --- |
| `index.html` | The whole site. Vim pages are `#/vim`, `#/lesson/3`, `#/practice`, `#/challenges`; Markdown pages are `#/markdown/lesson/3`, `#/markdown/playground`, `#/markdown/cheatsheet` |
| `assets/engine.*.js` | The Vim engine. A text model with no DOM code, so it runs in Node too |
| `assets/data.*.js` | Lessons, challenges and the command reference |
| `assets/app.*.js` | The page, saved progress and router, plus the Vim course UI: editor view, keyboard input (desktop, phone and IME), on-screen keyboard |
| `assets/markdown.*.js` | The Markdown engine: parser, safe HTML output, document comparison for checking tasks, and the editor's syntax colouring. No DOM code |
| `assets/md-data.*.js` | Markdown lessons, cheat sheet and playground sample |
| `assets/md-app.*.js` | The Markdown course pages: lessons, playground, cheat sheet |
| `assets/course-kit.*.js` | The lesson page and task runner the text courses share. A course registers with `OpenVim.registerCourse(factory)` and gets `#/<id>/...` |
| `assets/regex-data.*.js`, `regex-app.*.js` | Regex lessons and checker, and its pages |
| `assets/shell.*.js` | The pretend shell: an in-memory file system and about 30 commands, with pipes, redirection, `&&` and wildcards. No DOM code |
| `assets/shell-data.*.js`, `shell-app.*.js` | Shell lessons and checks, and the terminal pages |
| `assets/git.*.js` | The pretend Git, added to the pretend shell as `git`: commits, staging, branches, merges with conflicts, revert/reset, stash and a pretend `origin`. No DOM code |
| `assets/git-data.*.js`, `git-app.*.js` | Git lessons and checks, and the pages with the commit graph |
| `assets/yaml.*.js` | A YAML 1.2 reader for the parts people use (mappings, lists, scalars, quotes, block text, flow style, anchors and merges) with friendly errors, a YAML writer, and JSON errors with hints. No DOM code |
| `assets/yaml-data.*.js`, `yaml-app.*.js` | YAML & JSON lessons and checks, and the editor with its live JSON pane and the converter |
| `assets/app.*.css` | Styles, light and dark themes |
| `assets/tests.*.js` | Engine tests, also runnable in the browser at `#/tests` |
| `shared/` | The shared mini-apps site bar, theme and `?` shortcuts dialog, copied from [mini-apps-shared](https://github.com/adriankylam/mini-apps-shared). Don't edit it here |
| `icons/` | Favicon set (the adrianlam.com dog with the Tricks badge (a text caret), `caret` in the generator), made by mini-apps-shared's icon generator |
| `dog.png` | A stable image path for the Markdown image lessons |
| `_redirects`, `_headers` | Cloudflare Pages: old URLs redirect to `/`; hashed and versioned assets are cached forever |

## Working on it

Serve the folder with any static server, for example `python3 -m http.server`, and open http://localhost:8000.

After changing anything in `assets/`, give the files new content-hash names so browsers pick up the change:

```sh
node tools/rev.js        # renames assets/*.js|css and updates index.html
node tools/run-tests.js  # runs the engine tests
node tools/check-lessons.js  # plays every Vim task and challenge through the engine, and checks every Markdown task
node tools/markdown-tests.js # runs the Markdown engine tests
node tools/shell-tests.js    # runs the pretend shell tests
```

Internal names (`window.OpenVim`, the `openvim:v1` progress key) stay as they are, so nobody loses their progress.

## Deploying

Cloudflare Pages deploys the repository root as it is. Build command: none. Output directory: `/`.

## Licence

MIT. See [LICENSE](LICENSE).

## Tests on every push

`.github/workflows/test.yml` runs on every push: the app's own tests, if it has any, then `.github/smoke.mjs`, which opens the page in headless Chrome at desktop and phone sizes, in light and dark, and fails on any console error. To run it locally: `npm install --no-save playwright-core` and `node .github/smoke.mjs <static folder>` (set `CHROME_PATH` if Chrome isn't in the usual place).
