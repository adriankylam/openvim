// Tests for the Markdown engine: node tools/markdown-tests.js
// Each case is [name, markdown, expected HTML]. The expected HTML matches what
// CommonMark / GitHub produce, except that links open in a new tab.
const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, '..', 'assets');
require(path.join(dir, fs.readdirSync(dir).find((f) => /^markdown\.([0-9a-f]{8}\.)?js$/.test(f))));
const { Markdown } = globalThis.OpenVim;

const A = (href, text, title) => `<a href="${href}"${title ? ` title="${title}"` : ''} target="_blank" rel="noopener noreferrer">${text}</a>`;
const cases = [
  ['paragraphs', 'one\ntwo\n\nthree', '<p>one\ntwo</p>\n<p>three</p>'],
  ['hard break, spaces', 'one  \ntwo', '<p>one<br>\ntwo</p>'],
  ['hard break, backslash', 'one\\\ntwo', '<p>one<br>\ntwo</p>'],
  ['atx headings', '# One\n### Three ###\n####### seven', '<h1>One</h1>\n<h3>Three</h3>\n<p>####### seven</p>'],
  ['heading needs a space', '#hashtag', '<p>#hashtag</p>'],
  ['setext headings', 'Title\n=====\nSub\n---', '<h1>Title</h1>\n<h2>Sub</h2>'],
  ['emphasis', '*a* _b_ **c** __d__ ***e***', '<p><em>a</em> <em>b</em> <strong>c</strong> <strong>d</strong> <em><strong>e</strong></em></p>'],
  ['intraword underscore', 'snake_case_name and in*ter*word', '<p>snake_case_name and in<em>ter</em>word</p>'],
  ['nested emphasis', '**bold *and italic* text**', '<p><strong>bold <em>and italic</em> text</strong></p>'],
  ['unmatched star', '2 * 3 = 6', '<p>2 * 3 = 6</p>'],
  ['strikethrough', '~~gone~~ and ~one~', '<p><del>gone</del> and <del>one</del></p>'],
  ['code span', 'use `ls -la` or `` a`b ``', '<p>use <code>ls -la</code> or <code>a`b</code></p>'],
  ['no emphasis in code', '`*not*`', '<p><code>*not*</code></p>'],
  ['escapes', '\\*not italic\\* \\# \\[x\\]', '<p>*not italic* # [x]</p>'],
  ['html is text', '<b>hi</b>', '<p>&lt;b&gt;hi&lt;/b&gt;</p>'],
  ['bullet list', '- a\n- b\n* c', '<ul><li>a</li><li>b</li></ul>\n<ul><li>c</li></ul>'],
  ['ordered list', '3. three\n4. four', '<ol start="3"><li>three</li><li>four</li></ol>'],
  ['nested list', '- a\n  - b\n    - c\n- d', '<ul><li>a\n<ul><li>b\n<ul><li>c</li></ul></li></ul></li><li>d</li></ul>'],
  ['nested ordered in bullet', '1. one\n   - x\n2. two', '<ol><li>one\n<ul><li>x</li></ul></li><li>two</li></ol>'],
  ['loose list', '- a\n\n- b', '<ul><li><p>a</p></li><li><p>b</p></li></ul>'],
  ['task list', '- [ ] todo\n- [x] done', '<ul class="task-list"><li class="task-item"><input type="checkbox" disabled> todo</li><li class="task-item"><input type="checkbox" disabled checked> done</li></ul>'],
  ['list after paragraph', 'Text\n- a', '<p>Text</p>\n<ul><li>a</li></ul>'],
  ['ordered not 1 cannot interrupt', 'The year\n2024. was good', '<p>The year\n2024. was good</p>'],
  ['inline link', '[site](https://example.com "Title")', `<p>${A('https://example.com', 'site', 'Title')}</p>`],
  ['link with parens', '[w](https://en.wikipedia.org/wiki/Vim_(text_editor))', `<p>${A('https://en.wikipedia.org/wiki/Vim_(text_editor)', 'w')}</p>`],
  ['reference links', '[one][a] [Two] [three][]\n\n[a]: https://a.example\n[two]: <https://b.example> "B"\n[Three]: /c', `<p>${A('https://a.example', 'one')} ${A('https://b.example', 'Two', 'B')} ${A('/c', 'three')}</p>`],
  ['missing reference', '[nope][x]', '<p>[nope][x]</p>'],
  ['autolink', '<https://example.com> and <me@example.com>', `<p>${A('https://example.com', 'https://example.com')} and ${A('mailto:me@example.com', 'me@example.com')}</p>`],
  ['bare link', 'See https://example.com/a. Or www.example.com!', `<p>See ${A('https://example.com/a', 'https://example.com/a')}. Or ${A('http://www.example.com', 'www.example.com')}!</p>`],
  ['image', '![A dog](/dog.png "Good")', '<p><img src="/dog.png" alt="A dog" title="Good"></p>'],
  ['linked image', '[![alt](i.png)](https://x.example)', `<p>${A('https://x.example', '<img src="i.png" alt="alt">')}</p>`],
  ['unsafe link', '[x](javascript:alert(1))', `<p>${A('#', 'x')}</p>`],
  ['blockquote', '> quoted\nlazy\n>\n> second', '<blockquote><p>quoted\nlazy</p>\n<p>second</p></blockquote>'],
  ['nested quote', '> a\n>> b', '<blockquote><p>a</p>\n<blockquote><p>b</p></blockquote></blockquote>'],
  ['fenced code', '```js\nlet a = 1;\n\n*x*\n```', '<pre data-lang="js"><code class="language-js">let a = 1;\n\n*x*</code></pre>'],
  ['tilde fence', '~~~\ncode\n~~~', '<pre><code>code</code></pre>'],
  ['indented code', '    line 1\n    line 2', '<pre><code>line 1\nline 2</code></pre>'],
  ['indent does not interrupt paragraph', 'para\n    more', '<p>para\nmore</p>'],
  ['code in list', '- a\n\n  ```\n  x\n  ```', '<ul><li><p>a</p>\n<pre><code>x</code></pre></li></ul>'],
  ['thematic breaks', '***\n- - -\n___', '<hr>\n<hr>\n<hr>'],
  ['table', '| A | B |\n|:--|--:|\n| 1 | **2** |\n| 3 |', '<table><thead><tr><th style="text-align:left">A</th><th style="text-align:right">B</th></tr></thead><tbody><tr><td style="text-align:left">1</td><td style="text-align:right"><strong>2</strong></td></tr><tr><td style="text-align:left">3</td><td style="text-align:right"></td></tr></tbody></table>'],
  ['table without outer pipes', 'a | b\n--- | :-:\nc | d', '<table><thead><tr><th>a</th><th style="text-align:center">b</th></tr></thead><tbody><tr><td>c</td><td style="text-align:center">d</td></tr></tbody></table>'],
  ['escaped pipe in table', '| a |\n|---|\n| x \\| y |', '<table><thead><tr><th>a</th></tr></thead><tbody><tr><td>x | y</td></tr></tbody></table>'],
];

const sameCases = [
  ['star and underscore', '*a* and **b**', '_a_ and __b__', true],
  ['atx and setext', '# Hi', 'Hi\n==', true],
  ['bullet markers', '- a\n- b', '* a\n* b', true],
  ['spacing', 'one   two', 'one\ntwo', true],
  ['tight and loose', '- a\n- b', '- a\n\n- b', true],
  ['fence and indent', '```\nx\n```', '    x', true],
  ['italic is not bold', '*a*', '**a**', false],
  ['h1 is not h2', '# a', '## a', false],
  ['ordered start', '1. a', '2. a', false],
  ['checked', '- [ ] a', '- [x] a', false],
];

let failed = 0;
for (const [name, md, want] of cases) {
  const got = Markdown.toHtml(md);
  if (got !== want) { failed++; console.log(`FAIL ${name}\n  md   ${JSON.stringify(md)}\n  want ${want}\n  got  ${got}`); }
}
for (const [name, a, b, want] of sameCases) {
  if (Markdown.same(a, b) !== want) { failed++; console.log(`FAIL same: ${name} (want ${want})`); }
}
// The highlighter must keep the text exactly (the overlay lines up with the textarea).
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
for (const [name, md] of cases) {
  if (strip(Markdown.highlight(md)) !== md) { failed++; console.log(`FAIL highlight keeps text: ${name}`); }
}
const total = cases.length * 2 + sameCases.length;
console.log(`${total - failed}/${total} markdown tests passed`);
process.exit(failed ? 1 : 0);
