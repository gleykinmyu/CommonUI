import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdtemp, mkdir, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const browser = await chromium.launch(
  process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: process.env.BROWSER_CHANNEL || 'msedge' },
);
const temp = await mkdtemp(join(tmpdir(), 'ui-example-'));
try {
  await mkdir(join(temp, 'nested'));
  await writeFile(join(temp, 'nested', 'demo.txt'), '<b>Text only</b>');
  for (const width of [1280, 360]) {
    const p = await browser.newPage({ offline: true, viewport: { width, height: 840 } });
    p.setDefaultTimeout(3000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.goto(pathToFileURL('dist/demo/index.html').href);
    const btn = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
    const click = (name) => btn(name).click();
    const fits = async () =>
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Page overflow: ' + (await p.locator('h1').textContent()),
      );
    const entry = (name) => p.locator('.entry').filter({ hasText: name });
    await entry('Documents').waitFor();
    if (process.env.PREVIEW) await p.screenshot({ path: 'dist/screen' + width + '.png' });
    await fits();
    await click('Grid');
    assert.equal(await p.locator('ul.grid .entry').count(), 8);
    await click('Next');
    assert.equal(await p.locator('.entry').count(), 2);
    await click('Previous');
    await click('List');
    await entry('Documents').click();
    await entry('Drafts').click();
    await p.getByText('Empty folder').waitFor();
    await click('Up');
    await click('Back');
    await p.getByText('Empty folder').waitFor();
    await click('Forward');
    const search = p.getByRole('searchbox');
    await search.fill('OUTLINE');
    assert.equal(await p.locator('.entry').count(), 2);
    assert.match(await p.locator('.entry').first().textContent(), /Outline 2/);
    await click('Reverse order');
    assert.match(await p.locator('.entry').first().textContent(), /Outline 10/);
    await search.fill('NOMATCH');
    await p.getByText('No results').waitFor();
    await search.fill('');
    await p.getByLabel('Show', { exact: true }).selectOption('folder');
    assert.equal(await p.locator('.entry').count(), 1);
    await p.getByLabel('Show', { exact: true }).selectOption('all');
    await p.getByLabel('Sort by').selectOption('size');
    await click('New folder');
    await p.getByLabel('Name', { exact: true }).fill('Drafts');
    await click('Apply');
    await p.getByText('Name already used.').waitFor();
    await p.getByLabel('Name', { exact: true }).fill('Fresh');
    await click('Apply');
    await p.getByLabel('Select Fresh').check();
    await click('Rename');
    await p.getByLabel('Name', { exact: true }).fill('Renamed');
    await click('Apply');
    await p.getByLabel('Select Renamed').check();
    await p.getByLabel('Select Drafts').check();
    await click('Delete');
    await click('Cancel');
    assert.equal(await p.locator('li input:checked').count(), 2);
    await click('Delete');
    await click('Delete items');
    assert.equal(await p.locator('li input:checked').count(), 0);
    await click('Refresh');
    await entry('Budget').waitFor();
    assert.equal(await entry('Renamed').count(), 0);
    await p.locator('input[webkitdirectory]').setInputFiles(temp);
    await p.locator('.entry').first().click();
    await entry('nested').click();
    await entry('demo.txt').click();
    await p.getByText('<b>Text only</b>').waitFor();
    await click('Close');
    assert.equal(await btn('New folder').count(), 0);
    await click('Use samples');
    await entry('Documents').waitFor();
    await click('Media');
    await click('Play');
    await click('Pause');
    await click('Next');
    await p.getByRole('region', { name: 'Satellites' }).waitFor();
    await p.getByRole('slider', { name: 'Position' }).press('End');
    assert.equal(await p.getByRole('slider', { name: 'Position' }).inputValue(), '221');
    await click('Move up 2');
    assert.match(await p.getByRole('listitem').first().textContent(), /Satellites/);
    if (width > 400) {
      const items = p.getByRole('listitem');
      await items.first().dragTo(items.last());
      assert.match(await items.last().textContent(), /Satellites/);
    }
    await fits();
    await click('Data');
    await search.fill('Item 1');
    assert.equal(await p.locator('tbody tr').count(), 8);
    await click('Next page');
    assert.equal(await p.locator('tbody tr').count(), 3);
    await search.fill('');
    await click('Size (KB)');
    assert.equal(await p.locator('tbody td').nth(1).textContent(), '1');
    await click('Size (KB)');
    assert(Number(await p.locator('tbody td').nth(1).textContent()) > 700);
    await fits();
    await click('Device');
    assert(await btn('Send request').isDisabled());
    await click('Connect');
    await click('Send request');
    assert(await btn('Send request').isDisabled());
    await p.getByText('confirmed', { exact: true }).first().waitFor();
    await p.getByLabel('Response').selectOption('failure');
    await click('Send request');
    await p.getByText('failed', { exact: true }).waitFor();
    await p.getByLabel('Response').selectOption('timeout');
    await click('Send request');
    await p.locator('span[role=status]').filter({ hasText: 'timeout' }).waitFor();
    await click('Send request');
    await click('Disconnect');
    assert(await btn('Send request').isDisabled());
    await fits();
    await click('Editor');
    const title = p.getByLabel('Title');
    await title.fill('Example');
    await title.press('Tab');
    await click('Undo');
    assert.equal(await title.inputValue(), 'Heading');
    await click('Redo');
    assert.equal(await title.inputValue(), 'Example');
    await click('Undo');
    await p.getByLabel('Size').fill('30');
    await p.getByLabel('Size').press('Tab');
    assert(await btn('Redo').isDisabled());
    await click('Caption');
    assert.equal(await title.inputValue(), 'Caption');
    await fits();
    await click('Theme');
    await p.getByRole('radio', { name: 'Dark', exact: true }).check();
    await p.getByRole('radio', { name: 'Touch' }).check();
    await p.getByRole('radio', { name: 'Teal' }).check();
    assert.equal(
      await btn('Primary').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(9, 115, 101)',
    );
    await fits();
    await click('Files');
    await fits();
    await click('Basics');
    await fits();
    assert.deepEqual(errors, []);
    console.log('PASS offline playground', width);
    await p.close();
  }
} finally {
  await browser.close();
  await unlink(join(temp, 'nested', 'demo.txt'));
  await rmdir(join(temp, 'nested'));
  await rmdir(temp);
}
