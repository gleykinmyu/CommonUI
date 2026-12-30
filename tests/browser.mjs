import { checkControls } from './controls.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch(
    process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : { channel: process.env.BROWSER_CHANNEL || 'msedge' },
  );
  for (const width of [360, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 720 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(3000);
    await page.goto(new URL('/tests/index.html', server.resolvedUrls.local[0]).href);
    const button = (name) => page.getByRole('button', { name });
    const radio = (name) => page.getByRole('radio', { name });
    await radio('List').waitFor();
    assert(await radio('List').isChecked());
    assert(await radio('Map').isDisabled());
    await radio('List').focus();
    await page.keyboard.press('ArrowRight');
    assert(await radio('Grid').isChecked());
    assert.equal(await page.locator('output').textContent(), 'grid / 1');
    await radio('List').click();
    assert.equal(await page.locator('output').textContent(), 'list / 2');
    assert.equal(await page.evaluate(() => new FormData(document.forms[0]).get('view')), 'list');
    assert(await button('Delete').isDisabled());
    assert.equal(await button('Save').getAttribute('type'), 'button');
    await button('Save').click();
    assert(await button('Save').isDisabled());
    assert.equal(await button('Save').getAttribute('aria-busy'), 'true');
    const status = page.locator('[aria-live="polite"]');
    assert.equal(await status.textContent(), 'Saving');
    await button('Reset').click();
    assert(await button('Save').isEnabled());
    assert.equal(await status.textContent(), 'Ready');
    await checkControls(page);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(new URL('/tests/index.html?async', server.resolvedUrls.local[0]).href);
    await button(/^Slow/).click();
    await page
      .getByRole('region', { name: 'Remote' })
      .getByRole('button', { name: 'Up', exact: true })
      .click();
    await button('Complete stale read').click();
    await button(/^Retry/).click();
    await page.getByRole('alert').getByRole('button').click();
    await button(/^Recovered/).waitFor();
    assert.equal(await page.getByText('Stale result').count(), 0);
    await button('Submit').click();
    const result = page.locator('span[role=status]');
    await result.filter({ hasText: 'timeout' }).waitFor();
    await button('Submit').click();
    await result.filter({ hasText: 'confirmed' }).waitFor();
    await button('Complete old request').click();
    assert.equal(await result.textContent(), 'confirmed');
    const manager = page.getByRole('region', { name: 'Example files' });
    assert.equal(await manager.getByRole('checkbox').count(), 0);
    await button('Manage files').waitFor();
    await button('Manage row').waitFor();
    await button('Change mode').click();
    await manager.getByLabel('Select Choice.txt').check();
    assert.equal(await manager.getByRole('button', { name: /Manage/ }).count(), 0);
    assert.equal(await page.locator('#picked').textContent(), '');
    await manager.getByRole('button', { name: 'Open', exact: true }).click();
    assert.equal(await page.locator('#picked').textContent(), 'Choice.txt');
    await button('Change mode').click();
    await button('Manage row').waitFor();
    assert.equal(await manager.getByRole('checkbox').count(), 0);
    await page.goto(new URL('/tests/index.html?settings', server.resolvedUrls.local[0]).href);
    await button('Edit').click();
    await button('Load').click();
    await button('Flush').click();
    await page.getByText('error / 1 / 10').waitFor();
    await button('Flush').click();
    await page.getByText('saved / 1 / 1').waitFor();
    await page.reload();
    await button('Load').click();
    await page.getByText('restored / 10 / 10').waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', width);
  }
} finally {
  await browser?.close();
  await server.close();
}
