#!/usr/bin/env node
// Give every file in assets/, study/assets/ and typing/assets/ a content-hash
// name (app.3f2a91bc.js) and update the references in the pages and service
// workers. Run it after editing an asset:
//   node tools/rev.js
// It is safe to run repeatedly; unchanged files keep their names.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
// Each part of the site keeps its own assets folder; a page may also load the
// root assets (the shared section menu).
const parts = ['', 'study', 'typing'].filter((p) => fs.existsSync(path.join(root, p, 'assets')));
const pages = parts.flatMap((p) => ['index.html', 'sw.js'].map((f) => path.join(root, p, f))).filter((f) => fs.existsSync(f));
const text = new Map(pages.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

for (const part of parts) {
  const dir = path.join(root, part, 'assets');
  const prefix = (part ? `/${part}` : '') + '/assets/';
  for (const file of fs.readdirSync(dir)) {
    const m = /^(.+?)(?:\.[0-9a-f]{8})?\.(js|css)$/.exec(file);
    if (!m) continue;
    const [, base, ext] = m;
    const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex').slice(0, 8);
    const next = `${base}.${hash}.${ext}`;
    if (next !== file) fs.renameSync(path.join(dir, file), path.join(dir, next));
    // The lookbehind keeps /assets/app.js from matching inside /study/assets/app.js.
    const ref = new RegExp(`(?<![\\w.-])${escape(prefix + base)}(?:\\.[0-9a-f]{8})?\\.${ext}`, 'g');
    for (const [f, t] of text) text.set(f, t.replace(ref, prefix + next));
    if (next !== file) console.log(`${part ? part + '/' : ''}assets/${file} -> ${next}`);
  }
}
for (const [f, t] of text) fs.writeFileSync(f, t);
