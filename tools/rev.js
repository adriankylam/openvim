#!/usr/bin/env node
// Give every file in assets/ a content-hash name (app.3f2a91bc.js) and
// update the references in index.html. Run it after editing an asset:
//   node tools/rev.js
// It is safe to run repeatedly; unchanged files keep their names.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'assets');
const indexPath = path.join(root, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

for (const file of fs.readdirSync(dir)) {
  const m = /^(.+?)(?:\.[0-9a-f]{8})?\.(js|css)$/.exec(file);
  if (!m) continue;
  const [, base, ext] = m;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex').slice(0, 8);
  const next = `${base}.${hash}.${ext}`;
  if (next !== file) fs.renameSync(path.join(dir, file), path.join(dir, next));
  const ref = new RegExp(`/assets/${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.[0-9a-f]{8})?\\.${ext}`, 'g');
  html = html.replace(ref, `/assets/${next}`);
  console.log(`${file} -> ${next}`);
}
fs.writeFileSync(indexPath, html);
