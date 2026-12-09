// Extra smoke checks: in the Vim editor, ? is Vim's backward search, not the
// shortcuts dialog; the Markdown course loads, and solving a task ticks it off.
export default async function (page, { name, colorScheme, fail }) {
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
  await page.goto(page.url().split('#')[0].split('?')[0] + '?solo#/regex');
  await page.waitForSelector('.rx-pat');
  if (await page.locator('.site-header .brand').isVisible()) fail('?solo still shows the header');
}
