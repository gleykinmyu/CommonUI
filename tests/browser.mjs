import { checkControls } from './controls.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch(process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: process.env.BROWSER_CHANNEL || 'msedge' });
  for (const width of [360, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(3000);
    await page.goto(new URL('/tests/index.html', server.resolvedUrls.local[0]).href);
    const button = name => page.getByRole('button', { name });
    const radio = name => page.getByRole('radio', { name });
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
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS', width);
  }
} finally {
  await browser?.close();
  await server.close();
}
