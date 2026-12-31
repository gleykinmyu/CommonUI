import assert from 'node:assert/strict';
import {launch} from './launch.mjs';
import { pathToFileURL } from 'node:url';
import { readFile, mkdtemp, mkdir, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const browser=await launch();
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
    if (width === 360) {
      const fifth = await p.locator('.entry').nth(4).boundingBox();
      assert(fifth && fifth.y + fifth.height <= 800);
    }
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
    assert.equal(await p.getByRole('checkbox').count(), 0);
    await click('Actions for Fresh');
    await click('Rename');
    await p.getByLabel('Name', { exact: true }).fill('Renamed');
    await click('Apply');
    await click('Actions for Renamed');
    await click('Delete');
    await click('Cancel');
    await click('Actions for Renamed');
    await click('Delete');
    await click('Delete items');
    await click('Refresh');
    await entry('Budget').waitFor();
    assert.equal(await entry('Renamed').count(), 0);
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Upload')]);
    await chooser.setFiles(join(temp, 'nested', 'demo.txt'));
    await click('Actions for demo.txt');
    const [download] = await Promise.all([p.waitForEvent('download'), click('Download')]);
    assert.equal(download.suggestedFilename(), 'demo.txt');
    assert.equal(await readFile(await download.path(), 'utf8'), '<b>Text only</b>');
    const picker = p.getByRole('dialog', { name: 'Open document' });
    const pickButton = (name) => picker.getByRole('button', { name, exact: true });
    await click('Open document\u2026');
    await picker.getByLabel('Select Archive.zip').waitFor();
    assert.equal(await picker.getByText(/Upload|Download|Delete|Rename|New folder/).count(), 0);
    assert.equal(await picker.getByLabel('Select Documents').count(), 0);
    assert(await pickButton('Open').isDisabled());
    await picker.getByLabel('Select Archive.zip').check();
    await picker.getByRole('searchbox').fill('Index.json');
    await picker.getByText('1 selected outside this page').waitFor();
    await picker.locator('.entry').filter({ hasText: 'Index.json' }).click();
    assert.equal(await picker.getByText('1 selected outside this page').count(), 0);
    assert.equal(await picker.locator('li input:checked').count(), 1);
    await pickButton('Open').click();
    await p.getByText('Opened: Index.json', { exact: true }).waitFor();
    await click('Open document\u2026');
    assert(await pickButton('Open').isDisabled());
    await picker.getByRole('switch').click();
    await picker.getByLabel('Select Archive.zip').check();
    await picker.getByRole('searchbox').fill('Index.json');
    await picker.getByText('1 selected outside this page').waitFor();
    await picker.getByLabel('Select Index.json').check();
    await picker.locator('summary').click();
    await pickButton('Remove Archive.zip').click();
    assert.equal(await picker.getByText('1 selected outside this page').count(), 0);
    await pickButton('Clear selection').click();
    await picker.getByRole('searchbox').fill('');
    await picker.getByLabel('Select page').check();
    assert.equal(await picker.locator('li input:checked').count(), 3);
    await picker.getByRole('switch').click();
    assert(await pickButton('Open').isDisabled());
    await picker.getByRole('switch').click();
    await picker.locator('.entry').filter({ hasText: 'Documents' }).click();
    await picker.getByLabel('Select demo.txt').check();
    await picker.getByLabel('Select Budget.csv').check();
    if (process.env.PREVIEW) await p.screenshot({ path: 'dist/picker' + width + '.png' });
    await pickButton('Open').click();
    await p.getByText('Opened: demo.txt, Budget.csv').waitFor();
    await click('Open document\u2026');
    await picker.getByLabel('Select Archive.zip').check();
    await p.keyboard.press('Escape');
    await picker.waitFor({ state: 'hidden' });
    await p.getByText('Opened: demo.txt, Budget.csv').waitFor();
    await click('Open document\u2026');
    assert(await pickButton('Open').isDisabled());
    await pickButton('Cancel').click();
    await fits();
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
    await p.getByText('▶ Playing', { exact: true }).waitFor();
    await click('Pause');
    await p.getByText('Current', { exact: true }).waitFor();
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
    const dataTable=p.getByRole('table',{name:'Sample data'});
    assert.equal(await dataTable.locator('tbody tr').count(), 8);
    await click('Next page');
    assert.equal(await dataTable.locator('tbody tr').count(), 3);
    await search.fill('');
    await click('Size (KB)');
    assert.equal(await dataTable.locator('tbody td').nth(1).textContent(), '1');
    await click('Size (KB)');
    assert(Number(await dataTable.locator('tbody td').nth(1).textContent()) > 700);
    await fits();
    await click('Device');
    assert(await btn('Send request').isDisabled());
    await click('Connect');
    await click('Send request');
    assert(await btn('Send request').isDisabled());
    await p.getByText('confirmed', { exact: true }).first().waitFor();
    await p.getByLabel('Response', { exact: true }).selectOption('failure');
    await click('Send request');
    await p.getByText('failed', { exact: true }).waitFor();
    await p.getByLabel('Response', { exact: true }).selectOption('timeout');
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
    await p.evaluate(() => {
      window.draftWrites = 0;
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'commonui.demo.v1.draft') window.draftWrites++;
        return original.call(this, key, value);
      };
    });
    const nameField = p.getByLabel('Theme name');
    await nameField.evaluate(async (input) => {
      for (let n = 1; n <= 25; n++) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        input.value = 'Burst ' + n;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await p.getByText(/Draft pending/).waitFor();
    assert.equal(await p.evaluate(() => window.draftWrites), 0);
    await p.getByText('Draft saved locally').waitFor();
    assert.equal(await p.evaluate(() => window.draftWrites), 1);
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.getItem('commonui.demo.v1.draft')).name),
      'Burst 25',
    );
    console.log('PASS 25 edits in separate tasks, one draft write', width);
    await nameField.fill('Manual');
    await click('Save draft now');
    assert.equal(await p.evaluate(() => window.draftWrites), 2);
    await p.getByRole('radio', { name: 'Dark', exact: true }).check();
    await p.getByRole('radio', { name: 'Touch' }).check();
    await p.getByRole('radio', { name: 'Teal', exact: true }).check();
    assert.equal(
      await btn('Primary').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(9, 115, 101)',
    );
    const css = (locator, prop) => locator.evaluate((e, key) => getComputedStyle(e)[key], prop);
    await p.getByRole('radio', { name: 'Selection Berry' }).check();
    assert.equal(await css(btn('Toggle'), 'backgroundColor'), 'rgb(165, 57, 68)');
    assert.equal(await css(btn('Disabled'), 'opacity'), '0.48');
    assert.equal(await css(btn('Busy'), 'opacity'), '0.78');
    await p.getByLabel('Disabled opacity').press('End');
    assert.equal(await css(btn('Disabled'), 'opacity'), '0.85');
    const toggle = btn('Toggle');
    await toggle.hover();
    const hover = await css(toggle, 'boxShadow');
    await p.mouse.down();
    const pressed = await css(toggle, 'boxShadow');
    assert.notEqual(pressed, hover);
    await p.mouse.up();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    assert.equal(await css(toggle, 'boxShadow'), hover);
    await toggle.click();
    await toggle.focus();
    await p.keyboard.press('Tab');
    await p.keyboard.press('Shift+Tab');
    assert.equal(await css(toggle, 'outlineStyle'), 'solid');
    if (process.env.PREVIEW) await p.screenshot({ path: 'dist/states' + width + '.png' });
    await click('Light mode');
    assert.equal(await css(toggle, 'backgroundColor'), 'rgb(165, 57, 68)');
    await toggle.hover();
    await p.mouse.down();
    assert.notEqual(await css(toggle, 'boxShadow'), pressed);
    await p.mouse.up();
    await click('Dark mode');
    await fits();
    await p.getByRole('radio', { name: 'Night colors' }).check();
    await p.getByLabel('Surface', { exact: true }).fill('#151621');
    await p.getByLabel('Theme name').fill('Demo 05');
    await p.getByLabel('Font family').selectOption('mono');
    const save = async () => {
      const [download] = await Promise.all([p.waitForEvent('download'), click('Export JSON')]);
      return JSON.parse(await readFile(await download.path(), 'utf8'));
    };
    const original = await save();
    assert.equal(original.name, 'Demo 05');
    assert.equal(original.dark.surface, '#151621');
    assert.equal(original.typography.family, 'mono');
    assert.equal(original.mode, 'dark');
    assert.equal(original.states.disabledOpacity, 0.85);
    await click('Save to library');
    await btn('Apply Demo 05').waitFor();
    await p.getByLabel('Theme name').fill('Second');
    await click('Save to library');
    await p.getByLabel('Theme name').fill('Draft');
    const [backup] = await Promise.all([p.waitForEvent('download'), click('Export library')]);
    const buffer = await readFile(await backup.path());
    const archive = JSON.parse(buffer);
    assert.deepEqual(
      archive.themes.map((t) => t.name),
      ['Demo 05', 'Second'],
    );
    assert.equal(archive.draft.name, 'Draft');
    p.once('dialog', (d) => d.accept());
    await click('Delete Second');
    await click('Apply Indigo');
    const libraryFile = async (bytes) => {
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Import library')]);
      await chooser.setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: bytes });
    };
    await libraryFile(Buffer.from('{}'));
    await p.getByText(/Library import failed/).waitFor();
    await libraryFile(buffer);
    await p.getByText(/2 themes · 1 matching names/).waitFor();
    await fits();
    await click('Merge library');
    await p.getByText('Imported: 1 · Skipped: 1').waitFor();
    assert.equal((await save()).name, 'Indigo');
    await libraryFile(buffer);
    await p.getByText(/2 themes · 2 matching names/).waitFor();
    assert(await btn('Merge library').isDisabled());
    await p.getByLabel('Replace matching themes').check();
    await p.getByLabel(/Restore draft/).check();
    p.once('dialog', (d) => d.accept());
    await click('Merge library');
    await nameField.fill('Edited after restore');
    await click('Save draft now');
    await p.reload();
    await click('Theme');
    assert.deepEqual(await save(), { ...archive.draft, name: 'Edited after restore' });
    await click('Apply Demo 05');
    await p.reload();
    await click('Theme');
    assert.deepEqual(await save(), original);
    await click('Apply Lagoon');
    assert.equal((await save()).name, 'Lagoon');
    await click('Apply Demo 05');
    assert.deepEqual(await save(), original);
    await p.locator('summary').filter({ hasText: 'Contrast' }).click();
    await p.getByRole('radio', { name: 'Day colors' }).check();
    await p.getByLabel('Text', { exact: true }).fill('#ffffff');
    const low = p.locator('details .failed').filter({ hasText: 'Surface' }).first();
    await low.waitFor();
    assert.match(await low.innerText(), /1.00:1/);
    await fits();
    if (process.env.PREVIEW)
      await p.screenshot({ path: 'dist/contrast' + width + '.png', fullPage: true });
    p.once('dialog', (d) => d.dismiss());
    await click('Save to library');
    await click('Apply Demo 05');
    assert.deepEqual(await save(), original);
    await p.getByLabel('Theme name').fill('DEMO 05');
    p.once('dialog', (d) => d.accept());
    await click('Save to library');
    await btn('Apply DEMO 05').waitFor();
    assert.equal(await btn('Apply Demo 05').count(), 0);
    p.once('dialog', (d) => d.accept());
    await click('Delete DEMO 05');
    await btn('Apply DEMO 05').waitFor({ state: 'detached' });
    assert.equal((await save()).name, 'DEMO 05');
    await click('Reset theme · Indigo Focus');
    const load = async (buffer) => {
      const [picker] = await Promise.all([p.waitForEvent('filechooser'), click('Import JSON')]);
      await picker.setFiles({ name: 'demo.json', mimeType: 'application/json', buffer });
    };
    await load(Buffer.from(JSON.stringify(original)));
    await p.getByText('Imported Demo 05', { exact: true }).waitFor();
    assert.deepEqual(await save(), original);
    assert.equal(await css(btn('Disabled'), 'opacity'), '0.85');
    for (const buffer of [
      Buffer.from(JSON.stringify({ ...original, version: 42 })),
      Buffer.from('{'),
      Buffer.alloc(32769),
      Buffer.from([255]),
    ]) {
      await load(buffer);
      await p.getByRole('alert').filter({ hasText: 'Import failed' }).waitFor();
      assert.deepEqual(await save(), original);
    }
    await load(await readFile('demo/lagoon.theme.json'));
    await p.getByText('Imported Lagoon', { exact: true }).waitFor();
    for (const [colorScheme, color] of [
      ['dark', 'rgb(114, 223, 202)'],
      ['light', 'rgb(0, 104, 95)'],
    ]) {
      await p.emulateMedia({ colorScheme });
      assert.equal(await css(btn('Primary'), 'backgroundColor'), color);
    }
    await fits();
    await click('Reset theme · Indigo Focus');
    assert.equal((await save()).name, 'Indigo Focus');
    await nameField.fill('Pending conflict');
    await p.evaluate(() => localStorage.setItem('commonui.demo.v1.draft', '{'));
    await p.getByText(/Draft changed elsewhere/).waitFor();
    await click('Files');
    await fits();
    await click('Basics');
    await fits();
    await p.evaluate(() => {
      localStorage.setItem('commonui.demo.v1.draft', '{');
      localStorage.setItem('commonui.demo.v1.theme.bad', '{');
    });
    await p.reload();
    await click('Theme');
    await p.getByText(/Draft unreadable/).waitFor();
    await p.getByText(/Unreadable library entries/).waitFor();
    await click('Apply Lagoon');
    await p.getByLabel('Theme name').fill('');
    await p.getByText(/Draft paused/).waitFor();
    await p.reload();
    await click('Theme');
    assert.equal((await save()).name, 'Lagoon');
    const legacy = await p.evaluate(() => {
      localStorage.removeItem('commonui.demo.v1.themeSchema');
      localStorage.removeItem('commonui.demo.v1.theme.bad');
      return { ...localStorage };
    });
    await p.addInitScript(() => {
      window.blockedWrites = 0;
      Storage.prototype.setItem = () => {
        window.blockedWrites++;
        throw new Error('quota');
      };
    });
    await p.reload();
    await click('Theme');
    await p.getByText('Draft restored').waitFor();
    const [legacyBackup] = await Promise.all([p.waitForEvent('download'), click('Export library')]);
    const restored = JSON.parse(await readFile(await legacyBackup.path(), 'utf8'));
    assert.equal(restored.draft.name, 'Lagoon');
    assert.deepEqual(
      restored.themes.map((t) => t.name),
      ['Second'],
    );
    assert.equal(await p.evaluate(() => window.blockedWrites), 0);
    await click('Apply Indigo');
    await p.getByText(/Draft not saved/).waitFor();
    assert.deepEqual(await p.evaluate(() => ({ ...localStorage })), legacy);
    console.log('PASS legacy library export at quota', width);
    await p.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw Error('blocked');
        },
      }),
    );
    await p.reload();
    await click('Theme');
    assert(await btn('Save to library').isDisabled());
    await click('Apply Lagoon');
    assert.equal((await save()).name, 'Lagoon');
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
