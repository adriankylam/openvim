/*!
 * Markdown course UI: lessons, playground and cheat sheet. Loaded before
 * app.js, which owns the page, the saved state and the router, and calls
 * OpenVim.markdownCourse(ui) to get this course's pages.
 */
(function () {
  'use strict';

  window.OpenVim = window.OpenVim || {};

  window.OpenVim.markdownCourse = function (ui) {
    const { Markdown: M, mdLessons: lessons, mdCheatsheet: cheatsheet, mdPlaygroundText } = window.OpenVim;
    const { $, esc, store, save, mount, setCleanup, finePointer } = ui;
    if (!store.md) store.md = { done: {}, lesson: 0, draft: null };
    const md = store.md;
    const base = '#/markdown';

    /* ---------- editor: textarea with a coloured copy behind it, and a preview ---------- */

    function createEditor(opts) {
      const el = document.createElement('div');
      el.className = 'md-ed' + (opts.tall ? ' tall' : '');
      el.innerHTML = `
        <section class="md-pane md-src">
          <div class="md-pane-head"><span>Markdown</span><span class="spacer"></span><span class="md-count" aria-hidden="true"></span></div>
          <div class="md-input">
            <pre class="md-hl" aria-hidden="true"></pre>
            <textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Markdown editor"></textarea>
          </div>
        </section>
        <section class="md-pane md-out" aria-label="Preview">
          <div class="md-pane-head"><span>Preview</span></div>
          <div class="md-preview md-prose"></div>
        </section>`;
      const ta = $('textarea', el); const hl = $('.md-hl', el); const out = $('.md-preview', el); const count = $('.md-count', el);
      let raf = 0;
      function paint() {
        raf = 0;
        const v = ta.value;
        hl.innerHTML = M.highlight(v) + '\n ';
        const html = M.toHtml(v);
        out.innerHTML = html || '<p class="md-empty">The preview shows up here.</p>';
        const words = (v.match(/\S+/g) || []).length;
        count.textContent = words === 1 ? '1 word' : `${words} words`;
        ta.style.height = 'auto';
        ta.style.height = ta.scrollHeight + 'px';
      }
      const onInput = () => { if (!raf) raf = requestAnimationFrame(paint); if (opts.onInput) opts.onInput(ta.value); };
      ta.addEventListener('input', onInput);
      // Tab indents (for nested lists); Shift+Tab outdents. Esc then Tab leaves the editor.
      let escaped = false;
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { escaped = true; return; }
        if (e.key === 'Tab' && !escaped && !e.altKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          const v = ta.value; const s = ta.selectionStart; const en = ta.selectionEnd;
          const ls = v.lastIndexOf('\n', s - 1) + 1;
          if (e.shiftKey) {
            const cut = /^ {1,2}/.exec(v.slice(ls)); if (!cut) return;
            ta.setRangeText('', ls, ls + cut[0].length, 'preserve');
            ta.selectionStart = ta.selectionEnd = Math.max(ls, s - cut[0].length);
          } else if (s === en) ta.setRangeText('  ', s, en, 'end');
          else {
            const block = v.slice(ls, en).replace(/^/gm, '  ');
            ta.setRangeText(block, ls, en, 'select');
          }
          onInput();
          return;
        }
        escaped = false;
      });
      new ResizeObserver(() => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }).observe(el);
      return {
        el,
        get value() { return ta.value; },
        set(v) { ta.value = v; paint(); },
        focus() { ta.focus({ preventScroll: true }); const n = ta.value.length; ta.setSelectionRange(n, n); },
        flash() { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); },
        destroy() { cancelAnimationFrame(raf); }
      };
    }

    /* ---------- lessons ---------- */

    const doneCount = () => lessons.filter((l) => md.done[l.id]).length;
    const clampLesson = (n) => Math.max(0, Math.min(lessons.length - 1, n || 0));

    function renderLesson(index) {
      const lesson = lessons[index];
      md.lesson = index; save();
      const total = lessons.length;
      const list = lessons.map((l, i) => `<li><a href="${base}/lesson/${i + 1}" class="${md.done[l.id] ? 'done' : ''}"${i === index ? ' aria-current="page"' : ''}>${esc(l.title)}</a></li>`).join('');
      mount(`
        <div class="tutorial md-course">
          <details class="lesson-nav" ${window.innerWidth > 900 ? 'open' : ''}>
            <summary><div class="progress-head"><strong>Lessons</strong><span>${doneCount()} of ${total} done <span class="toggle">▾</span></span></div></summary>
            <div class="bar" role="progressbar" aria-label="Lessons done" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${doneCount()}"><i style="width:${(doneCount() / total) * 100}%"></i></div>
            <ol class="lesson-list">${list}</ol>
          </details>
          <article>
            <p class="eyebrow">Markdown · Lesson ${index + 1} of ${total}</p>
            <div class="lesson-head"><h1>${esc(lesson.title)}</h1></div>
            ${lesson.syntax.length ? `<div class="chips">${lesson.syntax.map((k) => `<code class="chip">${esc(k)}</code>`).join('')}</div>` : ''}
            <div class="lesson-body">${lesson.body}</div>
            <div id="lesson-work"></div>
            <div class="lesson-foot">
              ${index > 0 ? `<a class="btn" href="${base}/lesson/${index}">← <span class="long">${esc(lessons[index - 1].title)}</span><span class="short">Previous</span></a>` : ''}
              <span class="spacer"></span>
              ${index < total - 1 ? `<a class="btn" href="${base}/lesson/${index + 2}"><span class="long">${esc(lessons[index + 1].title)}</span><span class="short">Next</span> →</a>` : ''}
            </div>
          </article>
        </div>`);
      const work = $('#lesson-work');
      if (lesson.final) {
        if (!md.done[lesson.id]) { md.done[lesson.id] = true; save(); }
        work.innerHTML = `
          <div class="card md-sheet-card">${sheetHtml()}</div>
          <div class="row" style="margin-top:16px">
            <a class="btn primary" href="${base}/playground">Open the playground</a>
            <a class="btn" href="#/vim">Learn Vim next</a>
            <span class="spacer"></span>
            <button type="button" class="btn ghost" id="md-reset">Reset my Markdown progress</button>
          </div>`;
        $('#md-reset').addEventListener('click', () => {
          if (!window.confirm('Clear your Markdown lesson progress in this browser?')) return;
          md.done = {}; md.lesson = 0; save();
          location.hash = `${base}/lesson/1`;
        });
        return;
      }
      runLesson(work, lesson, index);
    }

    function runLesson(work, lesson, index) {
      work.innerHTML = '<div class="task" id="task"></div>';
      const taskEl = $('#task', work);
      let taskIdx = 0; let task = null; let solved = false; let timer = null;
      const editor = createEditor({ onInput: (v) => check(v) });
      work.append(editor.el);

      const dots = () => lesson.tasks.map((_, i) => `<i class="${i < taskIdx || (i === taskIdx && solved) ? 'done' : i === taskIdx ? 'now' : ''}"></i>`).join('');
      const isDone = (src) => (task.check ? task.check(src, M) : M.same(src, task.goal));

      function loadTask(i) {
        clearTimeout(timer);
        taskIdx = i; task = lesson.tasks[i]; solved = false;
        const goal = task.check
          ? `<div class="goal-preview">Goal: ${esc(task.want)}</div>`
          : `<div class="goal-preview">Make the preview look like this:<div class="md-goal md-prose">${M.toHtml(task.goal)}</div></div>`;
        taskEl.className = 'task';
        taskEl.innerHTML = `
          <div class="task-top"><span>Task ${i + 1} of ${lesson.tasks.length}</span><span class="dots">${dots()}</span><span class="solved-badge">✓ Done</span><span class="spacer"></span>
            <button type="button" class="btn ghost" data-act="reset" title="Start this task again">Reset</button>
            ${i < lesson.tasks.length - 1 ? '<button type="button" class="btn ghost" data-act="skip">Skip</button>' : ''}</div>
          <div class="task-prompt">${task.prompt}</div>
          ${goal}
          <div class="hint"><button type="button" class="linkish" data-act="answer" aria-expanded="false">Show one way to write it</button></div>
          <pre class="md-answer" hidden>${esc(task.check ? task.answer : task.goal)}</pre>`;
        editor.set(task.start);
        if (finePointer) editor.focus();
      }

      function finishLesson() {
        md.done[lesson.id] = true; save();
        const next = lessons[index + 1];
        taskEl.className = 'complete';
        taskEl.innerHTML = `<strong>Lesson complete.</strong><span class="spacer"></span>
          <button type="button" class="btn ghost" data-act="again">Do it again</button>
          ${next ? `<a class="btn primary" href="${base}/lesson/${index + 2}">Next: ${esc(next.title)} →</a>` : ''}`;
        const link = document.querySelector(`.lesson-list a[href="${base}/lesson/${index + 1}"]`);
        if (link) link.classList.add('done');
        const bar = $('.bar > i'); if (bar) bar.style.width = (doneCount() / lessons.length) * 100 + '%';
        const head = $('.progress-head span'); if (head) head.innerHTML = `${doneCount()} of ${lessons.length} done <span class="toggle">▾</span>`;
      }

      function check(src) {
        if (solved || !task || !isDone(src)) return;
        solved = true;
        taskEl.classList.add('solved');
        const d = $('.dots', taskEl); if (d) d.innerHTML = dots();
        editor.flash();
        timer = setTimeout(() => {
          if (taskIdx < lesson.tasks.length - 1) loadTask(taskIdx + 1); else finishLesson();
        }, 1100);
      }

      taskEl.addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]');
        if (!act) return;
        const a = act.dataset.act;
        if (a === 'answer') {
          const pre = $('.md-answer', taskEl); pre.hidden = !pre.hidden;
          act.setAttribute('aria-expanded', String(!pre.hidden));
          act.textContent = pre.hidden ? 'Show one way to write it' : 'Hide the answer';
          return;
        }
        if (a === 'reset') loadTask(taskIdx);
        if (a === 'skip') loadTask(taskIdx + 1);
        if (a === 'again') { work.innerHTML = ''; runLesson(work, lesson, index); return; }
        editor.focus();
      });

      loadTask(0);
      setCleanup(() => { clearTimeout(timer); editor.destroy(); });
    }

    /* ---------- cheat sheet ---------- */

    function sheetHtml() {
      return cheatsheet.map(([group, rows]) => `
        <h2 class="md-sheet-h">${esc(group)}</h2>
        <table class="md-sheet">
          <thead><tr><th>Type this</th><th>To get</th></tr></thead>
          <tbody>${rows.map(([src, what]) => `<tr><td><pre>${esc(src)}</pre><span class="md-sheet-what">${esc(what)}</span></td><td class="md-prose">${M.toHtml(src)}</td></tr>`).join('')}</tbody>
        </table>`).join('');
    }

    function renderSheet() {
      mount(`
        <div class="page-head"><h1>Markdown cheat sheet</h1><p>Everything from the lessons, with what each one turns into. It follows <a href="https://commonmark.org" target="_blank" rel="noopener">CommonMark</a> plus GitHub's tables, task lists and strikethrough.</p></div>
        <div class="card md-sheet-card">${sheetHtml()}</div>`);
    }

    /* ---------- playground ---------- */

    function renderPlayground() {
      mount(`
        <div class="page-head"><h1>Markdown playground</h1><p>Write anything and see it rendered as you type. Your text stays in this browser.</p></div>
        <div class="toolbar">
          <button type="button" class="btn" data-act="copy-md">Copy Markdown</button>
          <button type="button" class="btn" data-act="copy-html">Copy HTML</button>
          <span class="spacer"></span>
          <span class="muted md-status" role="status"></span>
          <button type="button" class="btn ghost" data-act="sample">Start over</button>
        </div>
        <div id="md-play"></div>`);
      let saveTimer = null;
      const editor = createEditor({
        tall: true,
        onInput: (v) => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { md.draft = v; save(); }, 300); }
      });
      $('#md-play').append(editor.el);
      editor.set(md.draft != null ? md.draft : mdPlaygroundText);
      const status = $('.md-status');
      let statusTimer = null;
      const say = (t) => { status.textContent = t; clearTimeout(statusTimer); statusTimer = setTimeout(() => { status.textContent = ''; }, 2000); };
      const copy = (text, what) => {
        const done = () => say(`${what} copied`);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => say('Could not copy'));
        else say('Copying is not available here');
      };
      const onClick = (e) => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.act === 'copy-md') copy(editor.value, 'Markdown');
        if (b.dataset.act === 'copy-html') copy(M.toHtml(editor.value), 'HTML');
        if (b.dataset.act === 'sample') {
          if (editor.value !== mdPlaygroundText && !window.confirm('Replace your text with the sample?')) return;
          editor.set(mdPlaygroundText); md.draft = null; save(); editor.focus();
        }
      };
      $('#main').addEventListener('click', onClick);
      if (finePointer) editor.focus();
      setCleanup(() => {
        clearTimeout(saveTimer); clearTimeout(statusTimer);
        md.draft = editor.value === mdPlaygroundText ? null : editor.value; save();
        editor.destroy(); $('#main').removeEventListener('click', onClick);
      });
    }

    /* ---------- routes ---------- */

    return {
      nav: [
        { href: `${base}`, section: 'md-tutorial', label: 'Tutorial' },
        { href: `${base}/playground`, section: 'md-playground', label: 'Playground' },
        { href: `${base}/cheatsheet`, section: 'md-cheatsheet', label: 'Cheat sheet' }
      ],
      titles: { 'md-tutorial': 'Interactive Markdown tutorial', 'md-playground': 'Markdown playground', 'md-cheatsheet': 'Markdown cheat sheet' },
      /** parts: the hash split on "/", after "markdown". Returns the nav section. */
      route(parts) {
        if (parts[0] === 'playground') { renderPlayground(); return 'md-playground'; }
        if (parts[0] === 'cheatsheet') { renderSheet(); return 'md-cheatsheet'; }
        if (parts[0] === 'lesson' && parts[1]) renderLesson(clampLesson(parseInt(parts[1], 10) - 1));
        else renderLesson(clampLesson(md.lesson));
        return 'md-tutorial';
      }
    };
  };
})();
