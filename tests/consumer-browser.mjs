import assert from 'node:assert/strict';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

// Run Vite in a child so native modules are unloaded before cleanup on Windows.
const [cwd, version] = process.argv.slice(2);
const browser = await chromium.launch(
  process.env.BROWSER_PATH
    ? { executablePath: process.env.BROWSER_PATH }
    : { channel: process.env.BROWSER_CHANNEL || 'msedge' },
);
try {
  const vite = await import(pathToFileURL(join(cwd, 'node_modules/vite/dist/node/index.js')).href);
  const host = { host: '127.0.0.1', port: 0 };
  const config = { root: cwd, logLevel: 'error', server: host, preview: host };
  await vite.build(config);
  for (const mode of ['dev', 'preview']) {
    const server = mode === 'dev' ? await vite.createServer(config) : await vite.preview(config);
    const page = await browser.newPage();
    try {
      if (mode === 'dev') await server.listen();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(10000);
      await page.goto(server.resolvedUrls.local[0]);
      await page.getByRole('button', { name: 'Set', exact: true }).click();
      const deck=page.getByRole('region',{name:'Sample',exact:true});
      await deck.getByRole('button',{name:'Play', exact:true}).click();
      await deck.getByRole('button',{name:'Pause', exact:true}).click();
      await page.waitForFunction(() => localStorage.getItem('commonui.v1.volume') === '72');
      await page.reload();
      await page.locator('output').filter({ hasText: '72' }).waitFor();
      assert.deepEqual(errors, []);
      console.log('PASS installed package', version, mode);
    } finally {
      await page.close();
      await server.close();
    }
  }
} finally {
  await browser.close();
}
