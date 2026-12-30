import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer as http } from 'node:http';
import { mkdtemp, readFile, writeFile, unlink, readdir, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const folder = await mkdtemp(join(tmpdir(), 'common-settings-'));
const path = join(folder, 'config.json');
let revision = 0,
  documentText = null,
  mode = 'ok';
const server = http(async (req, res) => {
  const tag = '"' + revision + '"';
  if (req.method === 'GET') {
    if (mode === 'fail') {
      res.writeHead(503).end();
      return;
    }
    if (documentText === null) {
      res.writeHead(404).end();
      return;
    }
    if (mode !== 'no-tag') res.setHeader('ETag', tag);
    res.end(documentText);
    return;
  }
  const match =
    documentText === null ? req.headers['if-none-match'] === '*' : req.headers['if-match'] === tag;
  if (req.method !== 'PUT' || !match || mode === 'conflict') {
    res.writeHead(412).end();
    return;
  }
  let text = '';
  req.setEncoding('utf8');
  for await (const chunk of req) text += chunk;
  documentText = text;
  revision++;
  res.writeHead(204).end();
});
try {
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve),
  );
  const url = 'http://127.0.0.1:' + server.address().port + '/preferences';
  const load = (name) => vite.ssrLoadModule('/src/lib/' + name + '.ts');
  const { createSettings, createBrowserAdapter, createHttpAdapter, migrateSettings } =
    await import('@gleykinmyu/common-ui/settings');
  const { createFileAdapter } = await import('@gleykinmyu/common-ui/settings/file');
  const { createThemeLibrary, createThemeStorage } = await load('themeStorage');
  const { createTheme } = await load('theme');
  const data = new Map([['other.draft', 'outside']]);
  const local = {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i],
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  for (const [name, open] of [
    ['browser', () => createBrowserAdapter(local, 'example')],
    ['file', () => createFileAdapter(path)],
    ['http', () => createHttpAdapter(url)],
  ]) {
    const adapter = open();
    const settings = createSettings(adapter);
    await assert.rejects(settings.set('bad', NaN), /Invalid JSON/);
    await assert.rejects(
      settings.transaction(async (v) => v.set('bad', 1)),
      /synchronous/,
    );
    assert.deepEqual(await settings.keys(), []);
    assert.equal(await settings.get('missing'), undefined);
    const upgrade = (steps) => settings.transaction((v) => migrateSettings(v, 'schema', steps));
    const first = (v) => {
      v.set('newKey', v.get('oldKey'));
      v.remove('oldKey');
    };
    await settings.set('oldKey', 42);
    await assert.rejects(
      upgrade([
        first,
        () => {
          throw Error('invalid migration');
        },
      ]),
      /invalid migration/,
    );
    assert.equal(await settings.get('oldKey'), 42);
    assert.equal(await settings.get('schema'), undefined);
    assert.equal(await settings.get('newKey'), undefined);
    const steps = [first, (v) => v.set('newKey', v.get('newKey') + 1)];
    await upgrade(steps);
    await upgrade(steps);
    assert.equal(await settings.get('newKey'), 43);
    assert.equal(await settings.get('schema'), 2);
    await assert.rejects(upgrade([first]), /Unsupported settings version/);
    await settings.set('theme.Earlier', { ...createTheme(), name: 'Earlier' });
    const migrated = createThemeLibrary(adapter);
    assert.equal((await migrated.list()).themes[0].name, 'Earlier');
    assert.equal(await settings.get('themeSchema'), undefined);
    assert.equal((await settings.get('theme.Earlier')).name, 'Earlier');
    await migrated.save({ ...createTheme(), name: 'New' });
    await migrated.remove('New');
    assert.equal(await settings.get('theme.Earlier'), undefined);
    assert.equal(await settings.get('themeSchema'), 1);
    await migrated.remove('Earlier');
    await settings.set('themeSchema', 9);
    await assert.rejects(migrated.writeDraft(createTheme()), /Unsupported settings version/);
    assert.equal(await settings.get('draft'), undefined);
    await settings.set('themeSchema', 1);
    const layout = { width: 420, list: [null, 0, true, 'Окно'] };
    await settings.set('layout', layout);
    assert.deepEqual(await createSettings(open()).get('layout'), layout);
    await settings.transaction((v) => {
      v.set('a.one', 1);
      v.set('a.two', null);
      v.remove('a.one');
      assert.deepEqual(v.keys('a.'), ['a.two']);
    });
    assert.equal(await settings.get('a.two'), null);
    await assert.rejects(
      settings.transaction((v) => {
        v.remove('layout');
        throw Error('cancel');
      }),
      /cancel/,
    );
    await assert.rejects(
      settings.transaction((v) => v.set('layout', NaN)),
      /Invalid JSON/,
    );
    await Promise.all([settings.set('order', 1), settings.set('order', 2)]);
    assert.equal(await settings.get('order'), 2);
    await settings.remove('order');
    const themes = createThemeLibrary(adapter);
    await Promise.all([themes.writeDraft(createTheme()), settings.set('extra', true)]);
    assert.equal(await settings.get('extra'), true);
    const theme = createTheme();
    theme.name = 'Океан';
    const save = themes.save(theme);
    theme.name = 'Draft';
    assert.equal(await save, true);
    await themes.writeDraft(theme);
    const item = { ...theme, name: 'Океан' };
    assert.equal(await themes.save(item), false);
    assert.deepEqual((await themes.list()).themes, [item]);
    assert.deepEqual(await createThemeLibrary(open()).readDraft(), theme);
    const archive = {
      format: 'commonui.theme-library',
      version: 1,
      themes: [item, theme],
      draft: item,
    };
    const before = revision;
    assert.deepEqual(await themes.importArchive(archive, { restoreDraft: true }), {
      imported: 1,
      skipped: 1,
    });
    if (name === 'http') assert.equal(revision, before + 1);
    assert.deepEqual(await themes.readDraft(), item);
    await themes.remove(item.name);
    assert.deepEqual((await themes.list()).themes, [theme]);
    assert.deepEqual(await settings.get('layout'), layout);
    console.log('PASS settings and theme library', name);
  }
  assert.equal(data.get('other.draft'), 'outside');
  assert.equal(createThemeStorage(local, 'example').readDraft().name, 'Океан');
  const remote = createSettings(createHttpAdapter(url));
  const original = documentText;
  for (const [status, pattern] of [
    ['no-tag', /ETag/],
    ['fail', /503/],
    ['conflict', /changed/],
  ]) {
    mode = status;
    await assert.rejects(remote.set('new', 1), pattern);
    assert.equal(documentText, original);
  }
  mode = 'ok';
  await remote.set('new', 2);
  const file = createSettings(createFileAdapter(path));
  const old = await readFile(path, 'utf8');
  await assert.rejects(
    file.transaction((v) => {
      writeFileSync(path, old + ' ');
      v.set('key', 1);
    }),
    /file changed/,
  );
  assert.equal(await readFile(path, 'utf8'), old + ' ');
  await writeFile(path, old);
  await writeFile(path + '.lock', 'busy');
  await assert.rejects(file.set('key', 1), /EEXIST/);
  await unlink(path + '.lock');
  assert.equal(await readFile(path, 'utf8'), old);
  for (const broken of ['{', '{"format":"commonui.settings","version":2,"values":{}}']) {
    await writeFile(path, broken);
    await assert.rejects(file.set('key', 1));
    assert.equal(await readFile(path, 'utf8'), broken);
  }
  assert.deepEqual(await readdir(folder), ['config.json']);
  console.log('PASS conflict handling and corrupt file protection');
} finally {
  server.close();
  await vite.close();
  await unlink(path).catch(() => {});
  await rmdir(folder);
}
