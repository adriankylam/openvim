// Extra smoke check for Vimbo: in the editor, ? is Vim's backward search, not the shortcuts dialog.
export default async function (page, { name, colorScheme, fail }) {
  if (name !== 'desktop' || colorScheme !== 'light') return;
  await page.goto(page.url().split('#')[0] + '#/practice');
  await page.waitForSelector('.editor');
  await page.click('.editor');
  await page.keyboard.press('Shift+Slash');
  if (await page.locator('dialog.mini-help[open]').count()) fail('? in the editor opened the shortcuts dialog');
  await page.keyboard.press('Escape');
}
