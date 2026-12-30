import assert from 'node:assert/strict';
import { copyFile, mkdtemp, unlink, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const previous = process.argv[2];
if (!previous) throw Error('Pass the previous standalone demo HTML file');
const browser = await chromium.launch(
  process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: process.env.BROWSER_CHANNEL || 'msedge' },
);
const folder = await mkdtemp(join(tmpdir(), 'theme-upgrade-'));
const target = join(folder, 'CommonUI.html');
try {
  const page = await browser.newPage({ offline: true });
  page.setDefaultTimeout(5000);
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  await copyFile(previous, target);
  await page.goto(pathToFileURL(target).href);
  await click('Theme');
  await page.getByLabel('Theme name').fill('Earlier');
  await click('Save to library');
  await page.getByLabel('Theme name').fill('Work in progress');
  await page.getByText('Draft saved locally').waitFor();
  const snapshot = () =>
    page.evaluate(() =>
      Object.fromEntries(
        Object.entries(localStorage).filter(([k]) => k.startsWith('commonui.demo.')),
      ),
    );
  const before = await snapshot();
  assert(before['commonui.demo.v1.theme.earlier']);
  assert(before['commonui.demo.v1.draft']);
  await page.goto('about:blank');
  await copyFile('dist/demo/index.html', target);
  await page.goto(pathToFileURL(target).href);
  await click('Theme');
  await page.getByRole('button', { name: 'Export library' }).waitFor();
  assert.equal(await page.getByLabel('Theme name').inputValue(), 'Work in progress');
  assert.deepEqual(await snapshot(), before);
  await page.reload();
  await click('Theme');
  assert.deepEqual(await snapshot(), before);
  await click('Apply Earlier');
  assert.equal(await page.getByLabel('Theme name').inputValue(), 'Earlier');
  await page.getByText('Draft saved locally').waitFor();
  assert.equal((await snapshot())['commonui.demo.v1.themeSchema'], '1');
  console.log('PASS in-place upgrade, saved theme and draft');
} finally {
  await browser.close();
  await unlink(target).catch(() => {});
  await rmdir(folder);
}
