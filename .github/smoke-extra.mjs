// Extra smoke checks: in the Vim editor, ? is Vim's backward search, not the
// shortcuts dialog; the Markdown course loads, and solving a task ticks it off.
export default async function (page, { name, colorScheme, fail }) {
  // The app switcher sits in the top-right corner at every size.
  const apps = await page.locator('.mini-apps > summary').boundingBox();
  // Its centre lines up with the Tricks icon (--app-icon-mid), 8px from the right edge.
  const mark = await page.locator('.site-header .brand img.mini-brand-icon').boundingBox();
  if (!apps || !mark || Math.abs((apps.y + apps.height / 2) - (mark.y + mark.height / 2)) > 2 || Math.round(page.viewportSize().width - apps.x - apps.width) !== 8) fail(`app switcher is not in the top-right corner in line with the icon (${JSON.stringify(apps)}, icon ${JSON.stringify(mark)})`);
  // The Tricks icon sits beside the name and both link to all courses.
  const icon = page.locator('.site-header .brand img.mini-brand-icon');
  if (!(await icon.isVisible())) fail('the Tricks icon is not shown beside the name');
  else if (!(await icon.evaluate((img) => img.complete && img.naturalWidth > 0))) fail('the Tricks icon did not load');
  if ((await page.locator('.site-header .brand').getAttribute('href')) !== '#/home') fail('the Tricks icon + name should link to all courses');
  if (name !== 'desktop' || colorScheme !== 'light') return;
  await page.goto(page.url().split('#')[0] + '#/practice');
  await page.waitForSelector('.editor');
  await page.click('.editor');
  await page.keyboard.press('Shift+Slash');
  if (await page.locator('dialog.mini-help[open]').count()) fail('? in the editor opened the shortcuts dialog');
  await page.keyboard.press('Escape');

  await page.goto(page.url().split('#')[0] + '#/markdown/lesson/4');
  await page.waitForSelector('.md-input textarea');
  await page.fill('.md-input textarea', 'I *really* like this.');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Markdown lesson 4 task 1 did not complete');
  if ((await page.locator('.md-preview em').textContent()) !== 'really') fail('Markdown preview did not render italics');
  await page.goto(page.url().split('#')[0] + '#/markdown/playground');
  await page.waitForSelector('.md-preview h1');
  await page.goto(page.url().split('#')[0] + '#/markdown/cheatsheet');
  await page.waitForSelector('.md-sheet');
  await page.goto(page.url().split('#')[0] + '#/regex/lesson/4');
  await page.waitForSelector('.rx-pat');
  await page.fill('.rx-pat', 'gr[ae]y');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Regex lesson 4 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/regex/playground');
  await page.waitForSelector('.rx-groups li');
  await page.goto(page.url().split('#')[0] + '#/home');
  if ((await page.locator('.course-card').count()) < 3) fail('Home page does not list the courses');
  // Study and Typing have cards too, and the section menu Study and Typing build
  // from TricksSections.courses lists the same courses as this page.
  if ((await page.locator('a.section-card[href="/study/"]').count()) !== 1 || (await page.locator('a.section-card[href="/typing/"]').count()) !== 1) fail('Home page does not link to Study and Typing');
  const listed = await page.evaluate(() => [...document.querySelectorAll('a.course-card:not(.section-card)')].map((a) => a.getAttribute('href').slice(2)).join());
  const shared = await page.evaluate(() => window.TricksSections.courses.map((c) => c.id).join());
  if (listed !== shared) fail(`assets/sections.*.js lists courses ${shared}, but the page has ${listed}`);
  await page.goto(page.url().split('#')[0] + '#/shell/lesson/3');
  await page.waitForSelector('.term-input');
  await page.fill('.term-input', 'cd projects');
  await page.press('.term-input', 'Enter');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Shell lesson 3 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/shell/playground');
  await page.waitForSelector('.term-tree pre');
  await page.goto(page.url().split('#')[0] + '#/git/lesson/1');
  await page.waitForSelector('.term-input');
  await page.fill('.term-input', 'git init');
  await page.press('.term-input', 'Enter');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Git lesson 1 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/git/playground');
  await page.waitForSelector('.gg-row');
  await page.goto(page.url().split('#')[0] + '#/yaml/lesson/1');
  await page.waitForSelector('.y-ed textarea');
  await page.fill('.y-ed textarea', 'name: Ada\ncity: Sydney');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('YAML lesson 1 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/yaml/playground');
  await page.waitForSelector('.y-out .y-json');
  await page.click('[data-lang="json"]');
  await page.waitForSelector('.y-out .y-yaml');
  await page.goto(page.url().split('#')[0] + '#/cmd/lesson/3');
  await page.waitForSelector('.term-input');
  await page.fill('.term-input', 'cd Documents');
  await page.press('.term-input', 'Enter');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Command Prompt lesson 3 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/cmd/playground');
  await page.waitForSelector('.term-tree pre');
  await page.goto(page.url().split('#')[0] + '#/docker/lesson/2');
  await page.waitForSelector('.term-input');
  await page.fill('.term-input', 'docker run alpine echo Hello from a container');
  await page.press('.term-input', 'Enter');
  await page.waitForTimeout(200);
  if (!(await page.locator('.task.solved').count())) fail('Docker lesson 2 task 1 did not complete');
  await page.goto(page.url().split('#')[0] + '#/docker/playground');
  await page.waitForSelector('.dk-wrap');
  await page.fill('.term-input', 'docker run -d -p 8080:80 nginx');
  await page.press('.term-input', 'Enter');
  await page.waitForSelector('.dk-running');
  await page.goto(page.url().split('#')[0] + '#/docker/reference');
  await page.waitForSelector('#dk-ref h2');
  await page.selectOption('.vs-lang', 'zh-cn');
  await page.waitForFunction(() => document.querySelector('#dk-ref').lang === 'zh-cn' && document.querySelectorAll('#dk-ref h2').length > 10);
  await page.selectOption('.vs-lang', 'en');
  await page.goto(page.url().split('#')[0] + '#/cheatsheet');
  await page.waitForSelector('.vsheet section li');
  await page.fill('.vs-filter', 'macro');
  if ((await page.locator('.vsheet section:visible').count()) < 1) fail('Cheat sheet filter hides everything');
  await page.selectOption('.vs-lang', 'de_de');
  await page.waitForFunction(() => document.querySelector('#vs').lang === 'de');
  await page.selectOption('.vs-lang', 'en_us');
  await page.goto(page.url().split('#')[0].split('?')[0] + '?solo#/regex');
  await page.waitForSelector('.rx-pat');
  if (await page.locator('.site-header .brand').isVisible()) fail('?solo still shows the header');
  if (await page.locator('.mini-apps').isVisible()) fail('?solo still shows the app switcher');
}
