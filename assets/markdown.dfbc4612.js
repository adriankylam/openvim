/*!
 * Markdown engine for the Markdown course: a CommonMark-style parser with the
 * common GitHub extras (tables, task lists, strikethrough, bare links).
 * No DOM code, so it runs in Node too. Raw HTML is shown as text, never run.
 *
 *   const ast = Markdown.parse(src)   // { type: 'doc', children: [...] }
 *   Markdown.toHtml(ast)              // safe HTML string
 *   Markdown.same(a, b)               // do two sources render the same document?
 *   Markdown.highlight(src)           // HTML for the editor's syntax colouring
 */
(function (root) {
  'use strict';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isBlank = (l) => /^[ \t]*$/.test(l);
  const indentOf = (l) => { let n = 0; for (const c of l) { if (c === ' ') n++; else if (c === '\t') n += 4 - (n % 4); else break; } return n; };
  /** Remove up to n columns of leading indentation. */
  function stripIndent(l, n) {
    let col = 0; let i = 0;
    while (i < l.length && col < n) {
      if (l[i] === ' ') { col++; i++; } else if (l[i] === '\t') { const w = 4 - (col % 4); if (col + w > n) return ' '.repeat(col + w - n) + l.slice(i + 1); col += w; i++; } else break;
    }
    return l.slice(i);
  }
  const normLabel = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();

  /* ---------- block patterns ---------- */

  const RE = {
    atx: /^ {0,3}(#{1,6})(?=[ \t]|$)(.*)$/,
    fence: /^( {0,3})(`{3,}|~{3,})[ \t]*(.*)$/,
    hr: /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/,
    quote: /^ {0,3}>/,
    item: /^( {0,3})([-+*]|\d{1,9}[.)])(?=[ \t]|$)([ \t]*)(.*)$/,
    setext: /^ {0,3}(=+|-+)[ \t]*$/,
    tableDelim: /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/,
    refDef: /^ {0,3}\[((?:[^\]\\]|\\.)+)\]:[ \t]*(<[^>\n]*>|\S+)(?:[ \t]+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^)\\]|\\.)*\)))?[ \t]*$/
  };

  function splitRow(line) {
    let s = line.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
    const cells = []; let cur = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; } else if (s[i] === '|') { cells.push(cur.trim()); cur = ''; } else cur += s[i];
    }
    cells.push(cur.trim());
    return cells;
  }

  /** Can this line start a block that interrupts a paragraph? */
  function interrupts(line) {
    if (RE.atx.test(line) || RE.hr.test(line) || RE.quote.test(line)) return true;
    const f = RE.fence.exec(line); if (f && !(f[2][0] === '`' && f[3].includes('`'))) return true;
    const m = RE.item.exec(line);
    if (m && m[4].trim() !== '') { if (!/\d/.test(m[2][0])) return true; if (parseInt(m[2], 10) === 1) return true; }
    return false;
  }

  /* ---------- blocks ---------- */

  function parseBlocks(lines, refs) {
    const out = [];
    let i = 0;
    const n = lines.length;
    while (i < n) {
      const line = lines[i];
      if (isBlank(line)) { i++; continue; }

      // Indented code (cannot interrupt a paragraph, which is handled below).
      if (indentOf(line) >= 4) {
        const body = [];
        while (i < n && (isBlank(lines[i]) || indentOf(lines[i]) >= 4)) { body.push(stripIndent(lines[i], 4)); i++; }
        while (body.length && isBlank(body[body.length - 1])) body.pop();
        out.push({ type: 'code', lang: '', text: body.join('\n') });
        continue;
      }

      let m = RE.fence.exec(line);
      if (m && !(m[2][0] === '`' && m[3].includes('`'))) {
        const ind = m[1].length; const fence = m[2]; const lang = m[3].trim().split(/\s+/)[0] || '';
        const body = []; i++;
        while (i < n) {
          const close = new RegExp('^ {0,3}' + (fence[0] === '`' ? '`' : '~') + '{' + fence.length + ',}[ \\t]*$');
          if (close.test(lines[i])) { i++; break; }
          body.push(stripIndent(lines[i], ind)); i++;
        }
        out.push({ type: 'code', lang, text: body.join('\n') });
        continue;
      }

      m = RE.atx.exec(line);
      if (m) {
        const text = m[2].replace(/^[ \t]+/, '').replace(/(?:^|[ \t]+)#+[ \t]*$/, '').replace(/[ \t]+$/, '');
        out.push({ type: 'heading', level: m[1].length, raw: text });
        i++; continue;
      }

      if (RE.hr.test(line)) { out.push({ type: 'hr' }); i++; continue; }

      if (RE.quote.test(line)) {
        const body = [];
        let lastPara = false;
        while (i < n) {
          const l = lines[i];
          if (RE.quote.test(l)) {
            const inner = l.replace(/^ {0,3}> ?/, '');
            body.push(inner);
            lastPara = !isBlank(inner) && !RE.fence.test(inner) && indentOf(inner) < 4;
            i++;
          } else if (lastPara && !isBlank(l) && !interrupts(l)) { body.push(l); i++; } else break;
        }
        out.push({ type: 'blockquote', children: parseBlocks(body, refs) });
        continue;
      }

      m = RE.item.exec(line);
      if (m) { i = parseList(lines, i, out, refs); continue; }

      // Table: a header row followed by a delimiter row with the same number of cells.
      if (line.includes('|') && i + 1 < n && RE.tableDelim.test(lines[i + 1]) && lines[i + 1].includes('-')) {
        const head = splitRow(line);
        const delim = splitRow(lines[i + 1]);
        if (head.length === delim.length) {
          const align = delim.map((d) => (d.startsWith(':') && d.endsWith(':') ? 'center' : d.endsWith(':') ? 'right' : d.startsWith(':') ? 'left' : ''));
          const rows = []; i += 2;
          while (i < n && !isBlank(lines[i]) && !interrupts(lines[i])) {
            const cells = splitRow(lines[i]).slice(0, head.length);
            while (cells.length < head.length) cells.push('');
            rows.push(cells); i++;
          }
          out.push({ type: 'table', align, head, rows });
          continue;
        }
      }

      // Paragraph (with setext headings and link reference definitions).
      const para = [];
      let setext = 0;
      while (i < n) {
        const l = lines[i];
        if (isBlank(l)) break;
        if (para.length) {
          const s = RE.setext.exec(l);
          if (s) { setext = s[1][0] === '=' ? 1 : 2; i++; break; }
          if (interrupts(l)) break;
          if (l.includes('|') && i + 1 < n && RE.tableDelim.test(lines[i + 1]) && splitRow(l).length === splitRow(lines[i + 1]).length) break;
        }
        para.push(l.replace(/^[ \t]+/, '')); i++;
      }
      // Link reference definitions at the start of the paragraph.
      while (para.length) {
        const d = RE.refDef.exec(para[0]);
        if (!d) break;
        const label = normLabel(d[1]);
        let href = d[2]; if (href.startsWith('<')) href = href.slice(1, -1);
        if (!refs[label]) refs[label] = { href: unescape(href), title: d[3] ? unescape(d[3].slice(1, -1)) : '' };
        para.shift();
      }
      if (!para.length) { if (setext === 2) out.push({ type: 'hr' }); continue; }
      const raw = para.join('\n').replace(/[ \t]+$/, '');
      if (setext) out.push({ type: 'heading', level: setext, raw });
      else out.push({ type: 'paragraph', raw });
    }
    return out;
  }

  function parseList(lines, i, out, refs) {
    const n = lines.length;
    const first = RE.item.exec(lines[i]);
    const ordered = /\d/.test(first[2][0]);
    const kind = ordered ? first[2].slice(-1) : first[2];
    const list = { type: 'list', ordered, start: ordered ? parseInt(first[2], 10) : 1, loose: false, children: [] };
    let sawBlankBetween = false;
    while (i < n) {
      const m = RE.item.exec(lines[i]);
      if (!m) break;
      if (indentOf(lines[i]) >= 4) break;
      const itemOrdered = /\d/.test(m[2][0]);
      if (itemOrdered !== ordered || (ordered ? m[2].slice(-1) : m[2]) !== kind) break;
      if (RE.hr.test(lines[i]) && !list.children.length) break;
      if (RE.hr.test(lines[i])) break;
      if (sawBlankBetween) list.loose = true;
      // Width of the marker plus the spaces after it decides how far content is indented.
      let spaces = m[3].replace(/\t/g, '    ').length;
      const emptyStart = m[4] === '';
      if (spaces > 4 || emptyStart) spaces = 1;
      const contentIndent = m[1].length + m[2].length + Math.max(1, spaces);
      const body = [emptyStart ? '' : ' '.repeat(Math.max(0, m[3].replace(/\t/g, '    ').length - spaces)) + m[4]];
      i++;
      let lastBlank = emptyStart;
      let lastPara = !emptyStart;
      while (i < n) {
        const l = lines[i];
        if (isBlank(l)) {
          if (emptyStart && body.length === 1) break; // an empty item may hold at most one blank line
          body.push(''); lastBlank = true; i++; continue;
        }
        if (indentOf(l) >= contentIndent) { body.push(stripIndent(l, contentIndent)); lastBlank = false; lastPara = true; i++; continue; }
        if (!lastBlank && lastPara && !interrupts(l) && !RE.item.test(l)) { body.push(l.replace(/^[ \t]+/, '')); i++; continue; }
        break;
      }
      // Trailing blank lines belong between items, not to this item.
      let trailing = 0;
      while (body.length > 1 && body[body.length - 1] === '') { body.pop(); trailing++; }
      sawBlankBetween = trailing > 0;
      // A blank line between two blocks inside an item makes the list loose.
      let inFence = null;
      for (let k = 0; k < body.length - 1; k++) {
        const f = RE.fence.exec(body[k]);
        if (inFence) { if (f && f[2][0] === inFence[0] && f[2].length >= inFence.length && !f[3].trim()) inFence = null; continue; }
        if (f) { inFence = f[2]; continue; }
        if (k > 0 && body[k] === '' && body[k + 1] !== '' && body[k - 1] !== '' && indentOf(body[k + 1]) === 0) list.loose = true;
      }
      let checked = null;
      const t = /^\[([ xX])\](?=[ \t])[ \t]*/.exec(body[0]);
      if (t) { checked = t[1] !== ' '; body[0] = body[0].slice(t[0].length); }
      list.children.push({ type: 'item', checked, children: parseBlocks(body, refs) });
      if (trailing && (i >= n || !RE.item.test(lines[i]))) break;
    }
    out.push(list);
    return i;
  }

  /* ---------- inlines ---------- */

  const PUNCT = /[!-/:-@[-`{-~¡-¿‐-‧‰-⁞]/;
  const WS = /\s/;
  const ESCAPABLE = /[!-/:-@[-`{-~]/;
  function unescape(s) { return s.replace(/\\([!-/:-@[-`{-~])/g, '$1'); }

  function parseLinkTail(s, p) {
    // s[p] === '('
    let i = p + 1;
    const skip = () => { while (i < s.length && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n')) i++; };
    skip();
    let href = '';
    if (s[i] === '<') {
      const j = s.indexOf('>', i);
      if (j < 0 || s.slice(i, j).includes('\n')) return null;
      href = s.slice(i + 1, j); i = j + 1;
    } else {
      let depth = 0; const st = i;
      while (i < s.length) {
        const c = s[i];
        if (c === '\\' && i + 1 < s.length) { i += 2; continue; }
        if (WS.test(c)) break;
        if (c === '(') depth++;
        if (c === ')') { if (depth === 0) break; depth--; }
        i++;
      }
      href = s.slice(st, i);
    }
    const before = i; skip();
    let title = '';
    if (i > before && (s[i] === '"' || s[i] === "'" || s[i] === '(')) {
      const close = s[i] === '(' ? ')' : s[i];
      let j = i + 1;
      while (j < s.length && s[j] !== close) { if (s[j] === '\\') j++; j++; }
      if (j >= s.length) return null;
      title = s.slice(i + 1, j); i = j + 1; skip();
    }
    if (s[i] !== ')') return null;
    return { href: unescape(href), title: unescape(title), end: i + 1 };
  }

  function parseInline(src, refs) {
    const nodes = [];
    const delims = []; // emphasis delimiter runs, in order
    const brackets = [];
    let text = '';
    const flush = () => { if (text) { nodes.push({ type: 'text', value: text }); text = ''; } };
    const s = src;
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        if (s[i + 1] === '\n') { text = text.replace(/ +$/, ''); flush(); nodes.push({ type: 'br' }); i += 2; while (s[i] === ' ') i++; continue; }
        if (i + 1 < s.length && ESCAPABLE.test(s[i + 1])) { text += s[i + 1]; i += 2; continue; }
        text += c; i++; continue;
      }
      if (c === '`') {
        let j = i; while (s[j] === '`') j++;
        const run = j - i;
        let k = j; let found = -1;
        while (k < s.length) {
          const a = s.indexOf('`', k); if (a < 0) break;
          let b = a; while (s[b] === '`') b++;
          if (b - a === run) { found = a; break; }
          k = b;
        }
        if (found < 0) { text += s.slice(i, j); i = j; continue; }
        let code = s.slice(j, found).replace(/\n/g, ' ');
        if (code.length > 2 && code[0] === ' ' && code[code.length - 1] === ' ' && code.trim()) code = code.slice(1, -1);
        flush(); nodes.push({ type: 'code', value: code });
        i = found + run; continue;
      }
      if (c === '<') {
        const a = /^<([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^\s<>]*)>/.exec(s.slice(i));
        if (a) { flush(); nodes.push({ type: 'link', href: a[1], title: '', children: [{ type: 'text', value: a[1] }] }); i += a[0].length; continue; }
        const e = /^<([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)>/.exec(s.slice(i));
        if (e) { flush(); nodes.push({ type: 'link', href: 'mailto:' + e[1], title: '', children: [{ type: 'text', value: e[1] }] }); i += e[0].length; continue; }
        text += c; i++; continue;
      }
      if (c === '!' && s[i + 1] === '[') {
        flush(); const node = { type: 'text', value: '![' }; nodes.push(node);
        brackets.push({ node, image: true, active: true, pos: i + 2, delimLen: delims.length });
        i += 2; continue;
      }
      if (c === '[') {
        flush(); const node = { type: 'text', value: '[' }; nodes.push(node);
        brackets.push({ node, image: false, active: true, pos: i + 1, delimLen: delims.length });
        i++; continue;
      }
      if (c === ']') {
        flush();
        const op = brackets.pop();
        if (!op) { text += ']'; i++; continue; }
        if (!op.active) { text += ']'; i++; continue; }
        const label = s.slice(op.pos, i);
        let target = null; let end = i + 1;
        if (s[i + 1] === '(') { const t = parseLinkTail(s, i + 1); if (t) { target = t; end = t.end; } }
        if (!target && s[i + 1] === '[') {
          const j = s.indexOf(']', i + 2);
          if (j >= 0) {
            const ref = s.slice(i + 2, j);
            const r = refs[normLabel(ref || label)];
            if (r) { target = r; end = j + 1; }
          }
        }
        if (!target) { const r = refs[normLabel(label)]; if (r && label.trim()) target = r; }
        if (!target) { text += ']'; i++; continue; }
        const at = nodes.indexOf(op.node);
        const inner = nodes.splice(at + 1);
        nodes.pop(); // the opener
        const innerDelims = delims.splice(op.delimLen);
        processEmphasis(inner, innerDelims);
        if (op.image) nodes.push({ type: 'image', src: target.href, title: target.title || '', alt: plain(inner) });
        else {
          nodes.push({ type: 'link', href: target.href, title: target.title || '', children: inner });
          for (const b of brackets) if (!b.image) b.active = false;
        }
        i = end; continue;
      }
      if (c === '*' || c === '_' || c === '~') {
        let j = i; while (s[j] === c) j++;
        const run = j - i;
        const before = i === 0 ? ' ' : s[i - 1];
        const after = j >= s.length ? ' ' : s[j];
        const left = !WS.test(after) && (!PUNCT.test(after) || WS.test(before) || PUNCT.test(before));
        const right = !WS.test(before) && (!PUNCT.test(before) || WS.test(after) || PUNCT.test(after));
        let canOpen = left; let canClose = right;
        if (c === '_') { canOpen = left && (!right || PUNCT.test(before)); canClose = right && (!left || PUNCT.test(after)); }
        if (c === '~' && run > 2) { canOpen = canClose = false; }
        flush();
        const node = { type: 'text', value: s.slice(i, j) };
        nodes.push(node);
        if (canOpen || canClose) delims.push({ node, ch: c, count: run, orig: run, canOpen, canClose });
        i = j; continue;
      }
      if (c === '\n') {
        if (/ {2,}$/.test(text)) { text = text.replace(/ +$/, ''); flush(); nodes.push({ type: 'br' }); } else { text = text.replace(/ +$/, ''); flush(); nodes.push({ type: 'softbreak' }); }
        i++; while (s[i] === ' ') i++;
        continue;
      }
      // Bare links (GitHub style): https://… or www.…
      if ((c === 'h' || c === 'w') && (i === 0 || /[\s*_~(]/.test(s[i - 1]))) {
        const a = /^(?:https?:\/\/|www\.)[^\s<]*[^\s<?!.,:*_~'"]/.exec(s.slice(i));
        if (a && /^(?:https?:\/\/|www\.)[a-zA-Z0-9-]/.test(a[0]) && !brackets.some((b) => b.active && !b.image)) {
          let url = a[0];
          // Drop a closing parenthesis that has no opening one in the link.
          while (url.endsWith(')') && (url.match(/\)/g) || []).length > (url.match(/\(/g) || []).length) url = url.slice(0, -1);
          flush();
          nodes.push({ type: 'link', href: url.startsWith('www.') ? 'http://' + url : url, title: '', children: [{ type: 'text', value: url }] });
          i += url.length; continue;
        }
      }
      text += c; i++;
    }
    flush();
    processEmphasis(nodes, delims);
    return mergeText(nodes);
  }

  function processEmphasis(nodes, delims) {
    let ci = 0;
    while (ci < delims.length) {
      const closer = delims[ci];
      if (!closer.canClose || closer.count === 0) { ci++; continue; }
      let oi = ci - 1; let opener = null;
      for (; oi >= 0; oi--) {
        const o = delims[oi];
        if (o.ch !== closer.ch || !o.canOpen || o.count === 0) continue;
        if (closer.ch === '~') { if (o.count !== closer.count) continue; } else if ((o.canClose || closer.canOpen) && (o.orig + closer.orig) % 3 === 0 && !(o.orig % 3 === 0 && closer.orig % 3 === 0)) continue;
        opener = o; break;
      }
      if (!opener) { ci++; continue; }
      const use = closer.ch === '~' ? closer.count : (opener.count >= 2 && closer.count >= 2 ? 2 : 1);
      const type = closer.ch === '~' ? 'del' : use === 2 ? 'strong' : 'em';
      const a = nodes.indexOf(opener.node); const b = nodes.indexOf(closer.node);
      const inner = nodes.splice(a + 1, b - a - 1);
      nodes.splice(a + 1, 0, { type, children: mergeText(inner) });
      opener.count -= use; closer.count -= use;
      opener.node.value = opener.node.value.slice(use);
      closer.node.value = closer.node.value.slice(use);
      delims.splice(oi + 1, ci - oi - 1);
      ci = oi + 1;
      if (opener.count === 0) { nodes.splice(nodes.indexOf(opener.node), 1); delims.splice(oi, 1); ci--; }
      if (closer.count === 0) { nodes.splice(nodes.indexOf(closer.node), 1); delims.splice(ci, 1); }
    }
  }

  function mergeText(nodes) {
    const out = [];
    for (const n of nodes) {
      if (n.type === 'text' && !n.value) continue;
      const last = out[out.length - 1];
      if (n.type === 'text' && last && last.type === 'text') last.value += n.value; else out.push(n.type === 'text' ? { type: 'text', value: n.value } : n);
    }
    return out;
  }

  function plain(nodes) {
    return nodes.map((n) => (n.type === 'text' || n.type === 'code' ? n.value : n.type === 'image' ? n.alt : n.type === 'softbreak' || n.type === 'br' ? ' ' : n.children ? plain(n.children) : '')).join('');
  }

  /* ---------- whole document ---------- */

  function finish(blocks, refs) {
    for (const b of blocks) {
      if (b.type === 'heading' || b.type === 'paragraph') { b.children = parseInline(b.raw, refs); delete b.raw; }
      if (b.type === 'table') { b.head = b.head.map((c) => parseInline(c, refs)); b.rows = b.rows.map((r) => r.map((c) => parseInline(c, refs))); }
      if (b.children && b.type !== 'heading' && b.type !== 'paragraph') finish(b.children, refs);
    }
    return blocks;
  }

  function parse(src) {
    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    const refs = {};
    const blocks = parseBlocks(lines, refs);
    return { type: 'doc', children: finish(blocks, refs) };
  }

  /* ---------- HTML ---------- */

  function safeUrl(u) {
    const t = String(u).trim();
    if (/^(?:javascript|vbscript|data|file):/i.test(t.replace(/[\s\u0000-\u001f]/g, ''))) return '#';
    return t;
  }

  function inlineHtml(nodes) {
    return nodes.map((n) => {
      switch (n.type) {
        case 'text': return esc(n.value);
        case 'softbreak': return '\n';
        case 'br': return '<br>\n';
        case 'code': return `<code>${esc(n.value)}</code>`;
        case 'em': return `<em>${inlineHtml(n.children)}</em>`;
        case 'strong': return `<strong>${inlineHtml(n.children)}</strong>`;
        case 'del': return `<del>${inlineHtml(n.children)}</del>`;
        case 'link': return `<a href="${esc(safeUrl(n.href))}"${n.title ? ` title="${esc(n.title)}"` : ''} target="_blank" rel="noopener noreferrer">${inlineHtml(n.children)}</a>`;
        case 'image': return `<img src="${esc(safeUrl(n.src))}" alt="${esc(n.alt)}"${n.title ? ` title="${esc(n.title)}"` : ''}>`;
        default: return '';
      }
    }).join('');
  }

  function blockHtml(blocks, tight) {
    return blocks.map((b) => {
      switch (b.type) {
        case 'heading': return `<h${b.level}>${inlineHtml(b.children)}</h${b.level}>`;
        case 'paragraph': return tight ? inlineHtml(b.children) : `<p>${inlineHtml(b.children)}</p>`;
        case 'hr': return '<hr>';
        case 'code': return `<pre${b.lang ? ` data-lang="${esc(b.lang)}"` : ''}><code${b.lang ? ` class="language-${esc(b.lang)}"` : ''}>${esc(b.text)}</code></pre>`;
        case 'blockquote': return `<blockquote>${blockHtml(b.children)}</blockquote>`;
        case 'list': {
          const tag = b.ordered ? 'ol' : 'ul';
          const start = b.ordered && b.start !== 1 ? ` start="${b.start}"` : '';
          const task = b.children.some((it) => it.checked !== null);
          const items = b.children.map((it) => {
            const box = it.checked === null ? '' : `<input type="checkbox" disabled${it.checked ? ' checked' : ''}> `;
            return `<li${it.checked !== null ? ' class="task-item"' : ''}>${box}${blockHtml(it.children, !b.loose)}</li>`;
          }).join('');
          return `<${tag}${start}${task ? ' class="task-list"' : ''}>${items}</${tag}>`;
        }
        case 'table': {
          const al = (k) => (b.align[k] ? ` style="text-align:${b.align[k]}"` : '');
          const head = b.head.map((c, k) => `<th${al(k)}>${inlineHtml(c)}</th>`).join('');
          const rows = b.rows.map((r) => `<tr>${r.map((c, k) => `<td${al(k)}>${inlineHtml(c)}</td>`).join('')}</tr>`).join('');
          return `<table><thead><tr>${head}</tr></thead>${rows ? `<tbody>${rows}</tbody>` : ''}</table>`;
        }
        default: return '';
      }
    }).join('\n');
  }

  function toHtml(astOrSrc) {
    const ast = typeof astOrSrc === 'string' ? parse(astOrSrc) : astOrSrc;
    return blockHtml(ast.children);
  }

  /* ---------- comparing documents ---------- */

  // A shape of the document with the details that don't change how it reads
  // removed: spacing inside text, tight or loose lists, which marker was used.
  function shapeInline(nodes) {
    const out = [];
    for (const n of nodes) {
      let s;
      if (n.type === 'text') s = { t: n.value };
      else if (n.type === 'softbreak') s = { t: ' ' };
      else if (n.type === 'br') s = { br: 1 };
      else if (n.type === 'code') s = { code: n.value };
      else if (n.type === 'image') s = { img: n.src.trim(), alt: n.alt.replace(/\s+/g, ' ').trim(), title: n.title };
      else if (n.type === 'link') s = { link: n.href.trim(), title: n.title, c: shapeInline(n.children) };
      else s = { [n.type]: shapeInline(n.children) };
      const last = out[out.length - 1];
      if (s.t !== undefined && last && last.t !== undefined) last.t += s.t; else out.push(s);
    }
    for (const s of out) if (s.t !== undefined) s.t = s.t.replace(/\s+/g, ' ');
    if (out.length && out[0].t !== undefined) { out[0].t = out[0].t.replace(/^ /, ''); if (!out[0].t) out.shift(); }
    const last = out[out.length - 1];
    if (last && last.t !== undefined) { last.t = last.t.replace(/ $/, ''); if (!last.t) out.pop(); }
    return out;
  }
  function shapeBlocks(blocks) {
    return blocks.map((b) => {
      switch (b.type) {
        case 'heading': return { h: b.level, c: shapeInline(b.children) };
        case 'paragraph': return { p: shapeInline(b.children) };
        case 'code': return { pre: b.text.split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, ''), lang: b.lang.toLowerCase() };
        case 'blockquote': return { quote: shapeBlocks(b.children) };
        case 'list': return { list: b.ordered ? 'ol' : 'ul', start: b.ordered ? b.start : undefined, items: b.children.map((it) => ({ checked: it.checked, c: shapeBlocks(it.children) })) };
        case 'table': return { table: b.align, head: b.head.map(shapeInline), rows: b.rows.map((r) => r.map(shapeInline)) };
        default: return { [b.type]: 1 };
      }
    });
  }
  const shape = (src) => shapeBlocks((typeof src === 'string' ? parse(src) : src).children);
  const same = (a, b) => JSON.stringify(shape(a)) === JSON.stringify(shape(b));

  /** Walk every node of a document (blocks, items, inlines and table cells). */
  function walk(ast, fn) {
    const visit = (n) => {
      fn(n);
      if (n.children) n.children.forEach(visit);
      if (n.type === 'table') { n.head.forEach((c) => c.forEach(visit)); n.rows.forEach((r) => r.forEach((c) => c.forEach(visit))); }
    };
    visit(ast);
  }
  function find(src, pred) { const ast = typeof src === 'string' ? parse(src) : src; const found = []; walk(ast, (n) => { if (pred(n)) found.push(n); }); return found; }

  /* ---------- editor colouring ---------- */

  const INLINE_HL = /(`+)[^`]*?\1|!?\[[^\]\n]*\]\([^)\n]*\)|!?\[[^\]\n]*\]\[[^\]\n]*\]|(\*\*|__)(?=\S)[^\n]*?\S\2|(\*|_)(?=[^\s*_])[^\n]*?[^\s*_]\3|~~(?=\S)[^\n]*?\S~~|<[a-zA-Z][a-zA-Z0-9+.-]*:[^\s>]*>|https?:\/\/[^\s<)]+|\\[!-/:-@[-`{-~]/g;
  function hlInline(line) {
    let out = ''; let last = 0; let m;
    INLINE_HL.lastIndex = 0;
    while ((m = INLINE_HL.exec(line))) {
      out += esc(line.slice(last, m.index));
      const t = m[0];
      if (t[0] === '`') out += `<span class="h-code">${esc(t)}</span>`;
      else if (t[0] === '\\') out += `<span class="h-mark">${esc(t)}</span>`;
      else if (t[0] === '[' || t.startsWith('![')) {
        const k = t.indexOf(']');
        out += `<span class="h-link">${esc(t.slice(0, k + 1))}</span><span class="h-url">${esc(t.slice(k + 1))}</span>`;
      } else if (t.startsWith('**') || t.startsWith('__')) out += `<span class="h-strong"><span class="h-mark">${esc(t.slice(0, 2))}</span>${esc(t.slice(2, -2))}<span class="h-mark">${esc(t.slice(-2))}</span></span>`;
      else if (t.startsWith('~~')) out += `<span class="h-del"><span class="h-mark">~~</span>${esc(t.slice(2, -2))}<span class="h-mark">~~</span></span>`;
      else if (t[0] === '*' || t[0] === '_') out += `<span class="h-em"><span class="h-mark">${esc(t[0])}</span>${esc(t.slice(1, -1))}<span class="h-mark">${esc(t[0])}</span></span>`;
      else out += `<span class="h-url">${esc(t)}</span>`;
      last = m.index + t.length;
    }
    return out + esc(line.slice(last));
  }

  function highlight(src) {
    const lines = String(src).split('\n');
    let fence = null;
    return lines.map((line) => {
      if (fence) {
        if (new RegExp('^ {0,3}' + (fence[0] === '`' ? '`' : '~') + '{' + fence.length + ',}[ \\t]*$').test(line)) { fence = null; return `<span class="h-mark">${esc(line)}</span>`; }
        return `<span class="h-code">${esc(line)}</span>`;
      }
      let m = RE.fence.exec(line);
      if (m && !(m[2][0] === '`' && m[3].includes('`'))) { fence = m[2]; return `<span class="h-mark">${esc(m[1] + m[2])}</span><span class="h-lang">${esc(line.slice(m[1].length + m[2].length))}</span>`; }
      if (/^ {0,3}#{1,6}(?=[ \t]|$)/.test(line)) { const k = line.indexOf('#'); let e = k; while (line[e] === '#') e++; return `<span class="h-head">${esc(line.slice(0, k))}<span class="h-mark">${esc(line.slice(k, e))}</span>${hlInline(line.slice(e))}</span>`; }
      if (RE.hr.test(line) || RE.setext.test(line)) return `<span class="h-mark">${esc(line)}</span>`;
      if (/^ {0,3}\|?[ \t]*:?-+:?[ \t]*\|/.test(line) && RE.tableDelim.test(line)) return `<span class="h-mark">${esc(line)}</span>`;
      let prefix = '';
      let rest = line;
      while ((m = /^( {0,3}> ?)/.exec(rest))) { prefix += `<span class="h-mark">${esc(m[1])}</span>`; rest = rest.slice(m[1].length); }
      m = /^([ \t]*)([-+*]|\d{1,9}[.)])([ \t]+)(\[[ xX]\](?=[ \t]))?/.exec(rest);
      if (m) {
        prefix += esc(m[1]) + `<span class="h-mark">${esc(m[2])}</span>${esc(m[3])}` + (m[4] ? `<span class="h-mark">${esc(m[4])}</span>` : '');
        rest = rest.slice(m[0].length);
      }
      if (rest.includes('|') && /^\s*\|/.test(rest)) return prefix + rest.split(/(\|)/).map((p) => (p === '|' ? '<span class="h-mark">|</span>' : hlInline(p))).join('');
      return prefix + hlInline(rest);
    }).join('\n');
  }

  root.Markdown = { parse, toHtml, same, shape, find, walk, plain, highlight, esc };
})(typeof window !== 'undefined' ? (window.OpenVim = window.OpenVim || {}) : (globalThis.OpenVim = globalThis.OpenVim || {}));
