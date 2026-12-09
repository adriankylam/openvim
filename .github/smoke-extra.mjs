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
}
