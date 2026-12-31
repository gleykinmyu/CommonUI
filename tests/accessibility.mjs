import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { launch } from './launch.mjs';
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
const failures = new Set();
try {
  browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL('/demo/', server.resolvedUrls.local[0]).href);
  await page.addScriptTag({ path: axe });
  let runs = 0;
  async function audit(label) {
    const results = await page.evaluate(async () => {
      const report = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
      });
      return report.violations.flatMap((v) =>
        v.nodes.map((n) => [v.id, n.html.slice(0, 120), n.failureSummary]),
      );
    });
    for (const [id, html, summary] of results) {
      const signature = id + ' ' + html.replace(/svelte-[a-z0-9]+/g, '');
      if (!failures.has(signature)) console.log(label, id, html, summary);
      failures.add(signature);
    }
    runs++;
  }
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  for (const mode of ['Light', 'Dark']) {
    if (mode === 'Dark') await click('Dark mode');
    await click('Commands');
    await page.getByLabel('Find a command').waitFor();
    await audit(mode + ' command palette');
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    for (const name of ['Files', 'Media', 'Data', 'Device', 'Editor', 'Theme', 'Basics', 'Studio', 'Catalog', 'Operator']) {
      await page.locator('aside nav').getByRole('button', { name, exact: true }).click();
      if (name === 'Theme') await page.locator('summary').filter({ hasText: 'Contrast' }).click();
      if(name==='Operator'){
        await page.getByLabel('Сценарий').selectOption('2');
        await audit(mode+' Operator alarms');
        await page.getByLabel('Сценарий').selectOption('4');
      }
      if(name==='Studio')await click('Mixer');
      await audit(mode + ' ' + name);
      if(name==='Studio'){
        const style=page.getByLabel('Interface style');
        await style.selectOption('professional');
        await click('Room mute');
        await click('Air solo');
        await audit(mode+' Professional mixer');
        await style.selectOption('industrial');
        await audit(mode+' Industrial mixer');
        await click('Reset mix');
        await style.selectOption('standard');
        await click('Mixer');
      }
      if (name === 'Files' || name === 'Basics') {
        await click(name === 'Files' ? 'Open document…' : 'Remove');
        await page.locator('dialog[open]').waitFor();
        await audit(mode + ' ' + name + ' dialog');
        if (name === 'Files') {
          await page.getByLabel('Select Archive.zip').check();
          await audit(mode + ' selection');
        }
        await page.keyboard.press('Escape');
        await page.locator('dialog[open]').waitFor({ state: 'hidden' });
        assert.equal(
          await page.evaluate(() => document.activeElement.textContent.trim()),
          name === 'Files' ? 'Open document…' : 'Remove',
        );
      }
    }
  }
  await page.setViewportSize({ width: 320, height: 700 });
  for (const tab of await page.locator('aside nav button').all()) {
    await tab.click();
    const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (excess > 0) failures.add((await tab.innerText()) + ' overflow ' + excess + 'px');
    if (excess > 0) console.log('Overflow', await tab.innerText(), excess);
  }
  console.log(runs, 'axe scans,', failures.size, 'distinct violations');
  assert.deepEqual(errors, []);
  assert.equal(failures.size, 0);
} finally {
  await browser?.close();
  await server.close();
}
