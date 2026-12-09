/*!
 * Markdown course content: lessons and the cheat sheet.
 *
 * A task starts with `start` in the editor. It is done when the editor
 * renders the same document as `goal` (Markdown.same: the spacing and which
 * marker you used don't matter), or, for open tasks, when `check(src, M)`
 * returns true; those give `answer` so tools/check-lessons.js can test them.
 * `want` describes an open task's goal in words, shown instead of a preview.
 */
(function (root) {
  'use strict';

  const has = (src, M, type, pred) => M.find(src, (n) => n.type === type && (!pred || pred(n))).length > 0;

  const lessons = [
    {
      id: 'md-welcome',
      title: 'What Markdown is',
      syntax: [],
      body: `
        <p><strong>Markdown</strong> is a way to format text using plain characters you can type anywhere. Put <code>**</code> around a word and it turns bold; start a line with <code>#</code> and it becomes a heading. The text stays readable as it is, and a program turns it into a formatted page.</p>
        <p>You'll find it in READMEs on GitHub, notes apps like Obsidian, chat apps like Slack and Discord, and most documentation sites.</p>
        <p>Each lesson has tasks. Type in the editor on the left (or on top, on a phone) and watch the preview. When your preview matches the goal, the task ticks off and the next one starts.</p>`,
      tasks: [
        { prompt: 'Replace <em>world</em> with your name. Any change that keeps it a single line of text counts.', start: 'Hello, world!', want: 'A greeting that no longer says "world".', check: (src) => !/world/i.test(src) && src.trim().length > 0 && !src.includes('\n\n'), answer: 'Hello, Adrian!' }
      ]
    },
    {
      id: 'md-paragraphs',
      title: 'Paragraphs and line breaks',
      syntax: ['blank line', 'two spaces', '\\'],
      body: `
        <p>A <strong>blank line</strong> starts a new paragraph. A single line break on its own does nothing: the lines are joined into one paragraph, which lets you wrap long lines in your editor without changing the result.</p>
        <p>To force a line break inside a paragraph, end the line with <strong>two spaces</strong> or a <strong>backslash</strong> <code>\\</code>. The backslash is easier to see.</p>
        <p class="tip">Extra spaces between words are ignored too. Markdown cares about the structure, not the exact spacing.</p>`,
      tasks: [
        { prompt: 'Split this into two paragraphs.', start: 'Roses are red.\nViolets are blue.', goal: 'Roses are red.\n\nViolets are blue.' },
        { prompt: 'Keep it one paragraph, but break the line after <em>Street</em>. Use a backslash at the end of the line.', start: '42 Wallaby Street\nSydney', goal: '42 Wallaby Street\\\nSydney' },
        { prompt: 'These lines should read as one paragraph. Remove the blank line.', start: 'Markdown was created in 2004\n\nby John Gruber and Aaron Swartz.', goal: 'Markdown was created in 2004 by John Gruber and Aaron Swartz.' }
      ]
    },
    {
      id: 'md-headings',
      title: 'Headings',
      syntax: ['#', '##', '###'],
      body: `
        <p>Start a line with <code>#</code> and a space to make a heading. More <code>#</code> signs make a smaller heading, down to <code>######</code> for level 6.</p>
        <pre class="md-sample"># Title\n## Section\n### Subsection</pre>
        <p>The space after the <code>#</code> matters: <code>#hashtag</code> stays plain text.</p>
        <p class="tip">There's an older style too: underline a line with <code>===</code> for level 1 or <code>---</code> for level 2. You'll see it in older READMEs.</p>`,
      tasks: [
        { prompt: 'Turn the first line into a level 1 heading.', start: 'Packing list\nThings to bring on the trip.', goal: '# Packing list\n\nThings to bring on the trip.' },
        { prompt: 'Make <em>Clothes</em> a level 2 heading and <em>Shoes</em> a level 3 heading.', start: '# Packing list\n\nClothes\n\nShoes', goal: '# Packing list\n\n## Clothes\n\n### Shoes' },
        { prompt: 'This heading isn\'t working. Fix it.', start: '##Getting started\n\nRun the installer.', goal: '## Getting started\n\nRun the installer.' }
      ]
    },
    {
      id: 'md-emphasis',
      title: 'Bold and italic',
      syntax: ['*italic*', '**bold**', '***both***'],
      body: `
        <p>Wrap text in one asterisk for <em>italic</em> and two for <strong>bold</strong>. Three gives you <strong><em>both</em></strong>. Underscores work the same way: <code>_italic_</code> and <code>__bold__</code>.</p>
        <pre class="md-sample">*italic*  **bold**  ***bold italic***\n_italic_  __bold__</pre>
        <p class="tip">Underscores inside a word are left alone, so <code>snake_case_name</code> stays as it is. Asterisks work inside words: <code>un*frigging*believable</code>.</p>`,
      tasks: [
        { prompt: 'Make <em>really</em> italic.', start: 'I really like this.', goal: 'I *really* like this.' },
        { prompt: 'Make <em>Warning:</em> bold.', start: 'Warning: the floor is wet.', goal: '**Warning:** the floor is wet.' },
        { prompt: 'Make <em>never</em> bold and italic at once.', start: 'Never ever skip leg day.', goal: '***Never*** ever skip leg day.' },
        { prompt: 'Make the whole sentence bold, and keep <em>very</em> italic inside it.', start: 'This is *very* important.', goal: '**This is *very* important.**' }
      ]
    },
    {
      id: 'md-code-strike',
      title: 'Inline code and strikethrough',
      syntax: ['`code`', '~~strike~~'],
      body: `
        <p>Put <strong>backticks</strong> around code, file names and commands: <code>\`npm install\`</code>. Text inside backticks is shown exactly as typed in a fixed-width font, and no other formatting happens inside it.</p>
        <p>If the code itself has a backtick, wrap it in two: <code>\`\` a\`b \`\`</code>.</p>
        <p>Two tildes on each side <del>strike text out</del>: <code>~~old price~~</code>. Strikethrough is a GitHub addition, but most Markdown apps support it.</p>`,
      tasks: [
        { prompt: 'Format <em>git status</em> as code.', start: 'Run git status to see what changed.', goal: 'Run `git status` to see what changed.' },
        { prompt: 'Format the file name as code. The asterisks should show up as typed, not make italics.', start: 'Delete the *.tmp files.', goal: 'Delete the `*.tmp` files.' },
        { prompt: 'Strike out the old price.', start: 'Now $20 $15!', goal: 'Now ~~$20~~ $15!' }
      ]
    },
    {
      id: 'md-escaping',
      title: 'Escaping special characters',
      syntax: ['\\*', '\\#', '\\_'],
      body: `
        <p>Sometimes you want a literal <code>*</code>, <code>#</code> or <code>_</code> without it formatting anything. Put a <strong>backslash</strong> before it.</p>
        <pre class="md-sample">\\*not italic\\*\n\\# not a heading\n1986\\. A great year</pre>
        <p>You can escape any punctuation character this way: <code>\\\` \\* \\_ \\{ \\} \\[ \\] \\( \\) \\# \\+ \\- \\. \\! \\|</code>.</p>`,
      tasks: [
        { prompt: 'This should show the asterisks, not italics. Escape them.', start: 'Rated *5 stars* by critics.', goal: 'Rated \\*5 stars\\* by critics.' },
        { prompt: 'This line became a heading by accident. Make it a normal paragraph that starts with the <code>#</code> sign.', start: '# 1 rule: be kind.', goal: '\\# 1 rule: be kind.' },
        { prompt: 'A year followed by a full stop starts a numbered list. Escape the full stop so it stays a sentence.', start: '1984. What a year.', goal: '1984\\. What a year.' }
      ]
    },
    {
      id: 'md-bullets',
      title: 'Bulleted lists',
      syntax: ['-', '*', '+'],
      body: `
        <p>Start each line with <code>-</code>, <code>*</code> or <code>+</code> and a space to make a bulleted list. Pick one and stick with it: switching markers starts a new list.</p>
        <pre class="md-sample">- Milk\n- Eggs\n- Bread</pre>
        <p class="tip">A list can follow a paragraph straight away, without a blank line.</p>`,
      tasks: [
        { prompt: 'Turn these lines into a bulleted list.', start: 'Milk\nEggs\nBread', goal: '- Milk\n- Eggs\n- Bread' },
        { prompt: 'Add <em>Butter</em> as a fourth item.', start: 'Shopping:\n- Milk\n- Eggs\n- Bread', goal: 'Shopping:\n- Milk\n- Eggs\n- Bread\n- Butter' },
        { prompt: 'The last item broke off into its own list. Make it one list of three.', start: '- Red\n- Green\n+ Blue', goal: '- Red\n- Green\n- Blue' }
      ]
    },
    {
      id: 'md-numbered',
      title: 'Numbered lists',
      syntax: ['1.', '2.', '1)'],
      body: `
        <p>Start lines with a number and a full stop (or a closing bracket) for a numbered list.</p>
        <pre class="md-sample">1. Preheat the oven\n2. Mix the batter\n3. Bake for 20 minutes</pre>
        <p>Only the first number counts: the rest are numbered in order whatever you type. Many people write <code>1.</code> on every line so reordering is easy. Starting at a number other than 1 starts the list there.</p>`,
      tasks: [
        { prompt: 'Make these steps a numbered list.', start: 'Open the lid\nAdd water\nPress start', goal: '1. Open the lid\n2. Add water\n3. Press start' },
        { prompt: 'Make the list count from 1, 2, 3. You only need to change one number.', start: '3. Wake up\n4. Make coffee\n5. Check messages', goal: '1. Wake up\n2. Make coffee\n3. Check messages' }
      ]
    },
    {
      id: 'md-nested',
      title: 'Nested lists',
      syntax: ['indent'],
      body: `
        <p>To put a list inside a list item, indent it so it lines up with the <strong>text</strong> of the item above: two spaces under <code>- </code>, three under <code>1. </code>.</p>
        <pre class="md-sample">- Fruit\n  - Apples\n  - Pears\n- Vegetables\n\n1. Prepare\n   - Wash the rice\n2. Cook</pre>
        <p>Indent a paragraph the same way to keep it inside the item.</p>`,
      tasks: [
        { prompt: 'Nest <em>Apples</em> and <em>Pears</em> under <em>Fruit</em>.', start: '- Fruit\n- Apples\n- Pears\n- Vegetables', goal: '- Fruit\n  - Apples\n  - Pears\n- Vegetables' },
        { prompt: 'Put a bulleted list with <em>Flour</em> and <em>Eggs</em> under step 1.', start: '1. Get ingredients\n2. Mix', goal: '1. Get ingredients\n   - Flour\n   - Eggs\n2. Mix' }
      ]
    },
    {
      id: 'md-tasks',
      title: 'Task lists',
      syntax: ['- [ ]', '- [x]'],
      body: `
        <p>Add <code>[ ]</code> after a list marker for a checkbox, and <code>[x]</code> for a ticked one. GitHub, Obsidian and many notes apps let you tick them by clicking.</p>
        <pre class="md-sample">- [x] Write the code\n- [ ] Write the tests\n- [ ] Ship it</pre>`,
      tasks: [
        { prompt: 'Make these a task list with nothing ticked yet.', start: '- Book flights\n- Pack bags\n- Water plants', goal: '- [ ] Book flights\n- [ ] Pack bags\n- [ ] Water plants' },
        { prompt: 'You booked the flights. Tick that one off.', start: '- [ ] Book flights\n- [ ] Pack bags\n- [ ] Water plants', goal: '- [x] Book flights\n- [ ] Pack bags\n- [ ] Water plants' }
      ]
    },
    {
      id: 'md-links',
      title: 'Links',
      syntax: ['[text](url)', '<url>'],
      body: `
        <p>Put the link text in square brackets and the address straight after it in round brackets:</p>
        <pre class="md-sample">[adrianlam.com](https://adrianlam.com)\n[Docs](https://example.com/docs "Read the docs")</pre>
        <p>The quoted part is an optional <strong>title</strong>, shown when you hover. To show the address itself as a link, wrap it in angle brackets: <code>&lt;https://example.com&gt;</code>. GitHub also links bare addresses that start with <code>https://</code> or <code>www.</code>.</p>`,
      tasks: [
        { prompt: 'Make <em>Wikipedia</em> a link to <code>https://wikipedia.org</code>.', start: 'Look it up on Wikipedia.', goal: 'Look it up on [Wikipedia](https://wikipedia.org).' },
        { prompt: 'Give the link the title <em>Home page</em>.', start: 'Visit [my site](https://adrianlam.com).', goal: 'Visit [my site](https://adrianlam.com "Home page").' },
        { prompt: 'Replace the address with a link that shows the full address, <code>https://example.com/help</code>, as its text. Use angle brackets.', start: 'Stuck? Go to example.com/help', goal: 'Stuck? Go to <https://example.com/help>' },
        { prompt: 'This link is broken: there\'s a space between the brackets. Fix it.', start: 'Read [the guide] (https://example.com/guide).', goal: 'Read [the guide](https://example.com/guide).' }
      ]
    },
    {
      id: 'md-ref-links',
      title: 'Reference links',
      syntax: ['[text][id]', '[id]: url'],
      body: `
        <p>Long addresses make a paragraph hard to read. A <strong>reference link</strong> puts a short label in the text and the address on its own line, anywhere in the document (usually at the end):</p>
        <pre class="md-sample">Built with [Vim][1] and [Markdown].\n\n[1]: https://www.vim.org\n[markdown]: https://commonmark.org</pre>
        <p>Labels ignore upper and lower case. <code>[Markdown]</code> on its own uses its text as the label. The definition lines don't appear in the result.</p>`,
      tasks: [
        { prompt: 'Make <em>CommonMark</em> a reference link with the label <code>cm</code>, pointing to <code>https://commonmark.org</code>.', start: 'The rules come from CommonMark.\n\n[cm]: https://commonmark.org', goal: 'The rules come from [CommonMark][cm].\n\n[cm]: https://commonmark.org' },
        { prompt: 'The link has no address yet. Add a definition for <code>docs</code> pointing to <code>https://example.com/docs</code>.', start: 'See [the docs][docs] for more.', goal: 'See [the docs](https://example.com/docs) for more.' }
      ]
    },
    {
      id: 'md-images',
      title: 'Images',
      syntax: ['![alt](src)'],
      body: `
        <p>An image looks like a link with an exclamation mark in front. The text in brackets is the <strong>alt text</strong>, read out by screen readers and shown if the image can't load, so describe what's in it.</p>
        <pre class="md-sample">![A sleepy dog](/icons/icon-192.v2.png "Our dog")</pre>
        <p>Wrap an image in a link to make it clickable: <code>[![alt](image.png)](https://example.com)</code>.</p>`,
      tasks: [
        { prompt: 'Show the image <code>/icons/icon-192.v2.png</code> with the alt text <em>A dog</em>.', start: 'Meet the mascot:\n\n', goal: 'Meet the mascot:\n\n![A dog](/icons/icon-192.v2.png)' },
        { prompt: 'This image has no alt text. Describe it as <em>Dog logo</em>.', start: '![](/icons/icon-192.v2.png)', goal: '![Dog logo](/icons/icon-192.v2.png)' },
        { prompt: 'Make the image a link to <code>https://adrianlam.com</code>.', start: '![A dog](/icons/icon-192.v2.png)', goal: '[![A dog](/icons/icon-192.v2.png)](https://adrianlam.com)' }
      ]
    },
    {
      id: 'md-quotes',
      title: 'Blockquotes',
      syntax: ['>', '>>'],
      body: `
        <p>Start a line with <code>&gt;</code> to quote it. Every line of the quote can have one, or just the first line of each paragraph. A <code>&gt;</code> on an empty line keeps two paragraphs in the same quote.</p>
        <pre class="md-sample">&gt; The best way to predict the future\n&gt; is to invent it.\n&gt;\n&gt; Alan Kay</pre>
        <p>Quotes can hold any other Markdown, including lists and more quotes: <code>&gt;&gt;</code> nests one inside another, which is how email replies look.</p>`,
      tasks: [
        { prompt: 'Make this a blockquote.', start: 'Simplicity is prerequisite for reliability.', goal: '> Simplicity is prerequisite for reliability.' },
        { prompt: 'Put both paragraphs in one quote.', start: '> Be yourself.\n\nEveryone else is already taken.', goal: '> Be yourself.\n>\n> Everyone else is already taken.' },
        { prompt: 'Make <em>Sounds good!</em> a quote nested inside the outer quote.', start: '> Lunch on Friday?\n>\n> Sounds good!', goal: '> Lunch on Friday?\n>\n>> Sounds good!' }
      ]
    },
    {
      id: 'md-code-blocks',
      title: 'Code blocks',
      syntax: ['```', '```js', '4 spaces'],
      body: `
        <p>For several lines of code, put a line of three backticks above and below. Everything between them is shown exactly as typed.</p>
        <pre class="md-sample">\`\`\`js\nconst greeting = 'hi';\nconsole.log(greeting);\n\`\`\`</pre>
        <p>The word after the opening backticks names the <strong>language</strong>, which GitHub and most sites use for syntax colours. Indenting every line by four spaces also makes a code block, but fences are clearer and can name a language.</p>
        <p class="tip">Three tildes <code>~~~</code> work as a fence too, handy when the code itself contains backticks.</p>`,
      tasks: [
        { prompt: 'Put the command in a code block.', start: 'Install it with:\n\nnpm install --save left-pad', goal: 'Install it with:\n\n```\nnpm install --save left-pad\n```' },
        { prompt: 'Mark the code block as <code>python</code>.', start: '```\nprint("hello")\n```', goal: '```python\nprint("hello")\n```' },
        { prompt: 'The asterisks are being read as Markdown. Put the two lines in a code block so they show as typed.', start: 'let x = 2 * y;\nlet z = x * 3;', goal: '```\nlet x = 2 * y;\nlet z = x * 3;\n```' }
      ]
    },
    {
      id: 'md-rules',
      title: 'Horizontal rules',
      syntax: ['---', '***', '___'],
      body: `
        <p>Three or more hyphens, asterisks or underscores on a line of their own draw a horizontal rule, a line across the page that separates sections.</p>
        <pre class="md-sample">Chapter one ends here.\n\n---\n\nChapter two.</pre>
        <p class="tip">Leave a blank line above <code>---</code>. Straight under a line of text, it turns that line into a level 2 heading instead.</p>`,
      tasks: [
        { prompt: 'Separate the two parts with a horizontal rule.', start: 'Part one.\n\nPart two.', goal: 'Part one.\n\n---\n\nPart two.' },
        { prompt: 'The rule turned <em>The end</em> into a heading. Make it a paragraph followed by a rule.', start: 'The end\n---', goal: 'The end\n\n---' }
      ]
    },
    {
      id: 'md-tables',
      title: 'Tables',
      syntax: ['|', '---', ':--:'],
      body: `
        <p>Separate columns with pipes <code>|</code>. The second line, made of hyphens, splits the header from the rows. Colons in it align the column: <code>:--</code> left, <code>:-:</code> centre, <code>--:</code> right.</p>
        <pre class="md-sample">| Fruit  | Price |\n| :----- | ----: |\n| Apple  | $1.20 |\n| Banana | $0.50 |</pre>
        <p>The columns don't have to line up in the source; the pipes at the start and end of each line are optional. Tables are a GitHub addition, supported almost everywhere.</p>`,
      tasks: [
        { prompt: 'Add the line under the header that makes this a table.', start: '| Name | Role |\n| Ada | Engineer |', goal: '| Name | Role |\n| --- | --- |\n| Ada | Engineer |' },
        { prompt: 'Add a row for <em>Grace</em>, whose role is <em>Admiral</em>.', start: '| Name | Role |\n| --- | --- |\n| Ada | Engineer |', goal: '| Name | Role |\n| --- | --- |\n| Ada | Engineer |\n| Grace | Admiral |' },
        { prompt: 'Right-align the <em>Price</em> column.', start: '| Item | Price |\n| --- | --- |\n| Tea | $4 |\n| Cake | $6.50 |', goal: '| Item | Price |\n| --- | ---: |\n| Tea | $4 |\n| Cake | $6.50 |' }
      ]
    },
    {
      id: 'md-readme',
      title: 'Putting it together: a README',
      syntax: [],
      body: `
        <p>A README is the front page of a project, and the place you'll write Markdown most. Time to use what you've learned in one document.</p>
        <p>This lesson's tasks build one up step by step. Each one keeps what you did in the last.</p>`,
      tasks: [
        { prompt: 'Make the first line a level 1 heading and put <em>tiny</em> in italics.', start: 'Weatherly\nA tiny weather app for your terminal.', goal: '# Weatherly\n\nA *tiny* weather app for your terminal.' },
        { prompt: 'Add a level 2 heading <em>Install</em>, then a code block with <code>npm install -g weatherly</code>.', start: '# Weatherly\n\nA *tiny* weather app for your terminal.\n', goal: '# Weatherly\n\nA *tiny* weather app for your terminal.\n\n## Install\n\n```\nnpm install -g weatherly\n```' },
        { prompt: 'Add a level 2 heading <em>Features</em> with a bulleted list: <em>Hourly forecast</em>, <em>Rain alerts</em>.', start: '# Weatherly\n\nA *tiny* weather app for your terminal.\n\n## Install\n\n```\nnpm install -g weatherly\n```\n', goal: '# Weatherly\n\nA *tiny* weather app for your terminal.\n\n## Install\n\n```\nnpm install -g weatherly\n```\n\n## Features\n\n- Hourly forecast\n- Rain alerts' },
        { prompt: 'Finish with a line that says <em>MIT licence</em>, where <em>MIT</em> links to <code>LICENSE</code>.', start: '# Weatherly\n\nA *tiny* weather app for your terminal.\n\n## Install\n\n```\nnpm install -g weatherly\n```\n\n## Features\n\n- Hourly forecast\n- Rain alerts\n', goal: '# Weatherly\n\nA *tiny* weather app for your terminal.\n\n## Install\n\n```\nnpm install -g weatherly\n```\n\n## Features\n\n- Hourly forecast\n- Rain alerts\n\n[MIT](LICENSE) licence' }
      ]
    },
    {
      id: 'md-done',
      title: 'Cheat sheet',
      syntax: [],
      final: true,
      body: '<p>You\'ve covered the Markdown that people use every day. Here it all is on one page. Try anything in the playground.</p>'
    }
  ];

  // [Markdown source, what it's for]. Shown with the rendered result.
  const cheatsheet = [
    ['Text', [
      ['*italic* or _italic_', 'Italic'],
      ['**bold** or __bold__', 'Bold'],
      ['***bold italic***', 'Both'],
      ['~~struck~~', 'Strikethrough'],
      ['`code`', 'Inline code'],
      ['\\*not italic\\*', 'Escape a character'],
      ['Line one\\\nline two', 'Line break']
    ]],
    ['Headings', [
      ['# Title', 'Level 1'],
      ['## Section', 'Level 2'],
      ['### Subsection', 'Level 3, down to ######']
    ]],
    ['Lists', [
      ['- One\n- Two', 'Bullets (- * or +)'],
      ['1. One\n2. Two', 'Numbered'],
      ['- Fruit\n  - Apple', 'Nested (indent to the text)'],
      ['- [x] Done\n- [ ] To do', 'Task list']
    ]],
    ['Links and images', [
      ['[text](https://example.com)', 'Link'],
      ['[text](https://example.com "Title")', 'Link with a title'],
      ['<https://example.com>', 'Address as a link'],
      ['[text][id]\n\n[id]: https://example.com', 'Reference link'],
      ['![Alt text](/icons/icon-32.v2.png)', 'Image']
    ]],
    ['Blocks', [
      ['> Quoted text', 'Blockquote'],
      ['```js\nlet a = 1;\n```', 'Code block with a language'],
      ['---', 'Horizontal rule'],
      ['| A | B |\n| :-- | --: |\n| 1 | 2 |', 'Table, aligned left and right']
    ]]
  ];

  const playgroundText = [
    '# Markdown playground',
    '',
    'Type on this side and the preview updates as you go. Your text is **saved in this browser**.',
    '',
    '## Try some things',
    '',
    '- *Italic*, **bold** and ~~strikethrough~~',
    '- `inline code` and [a link](https://adrianlam.com)',
    '- [x] A ticked task',
    '- [ ] One still to do',
    '',
    '> A quote, for good measure.',
    '',
    '```js',
    "console.log('Code blocks too');",
    '```',
    '',
    '| Left | Centre | Right |',
    '| :--- | :----: | ----: |',
    '| a    |   b    |     c |',
    ''
  ].join('\n');

  root.OpenVim = Object.assign(root.OpenVim || {}, { mdLessons: lessons, mdCheatsheet: cheatsheet, mdPlaygroundText: playgroundText, mdHas: has });
})(typeof window !== 'undefined' ? window : globalThis);
