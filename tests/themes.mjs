import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv from 'ajv';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { createTheme, validateTheme, parseTheme, serializeTheme, maxThemeBytes } =
    await server.ssrLoadModule('/src/lib/theme.ts');
  const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
  const schema = await json('src/lib/theme-v1.schema.json');
  const check = new Ajv({ strict: true }).compile(schema);
  const base = createTheme();
  const {parseAppearance,serializeAppearance}=await server.ssrLoadModule('/src/lib/appearance.ts');
  const legacy=serializeTheme(base);
  assert.equal(parseAppearance(legacy).style,'standard');
  assert.equal(parseAppearance('\uFEFF'+legacy,'professional').style,'professional');
  for (const style of ['standard','professional','industrial']) {
    const json=serializeAppearance(base,style);
    const current=JSON.parse(json);
    assert.deepEqual(parseAppearance(json),{format:'commonui.appearance',version:2,style,theme:base});
    for(const bad of [{style:'unknown'},{version:3},{extra:1},{theme:{}},{format:'invalid'}])
      assert.throws(()=>parseAppearance(JSON.stringify({...current,...bad})));
  }
  console.log('PASS appearance v2, legacy v1 and malformed styles');
  const alt = await json('demo/lagoon.theme.json');
  assert.deepEqual(base, await json('src/lib/indigo.theme.json'));
  const { contrastRatio, checkThemeContrast } = await server.ssrLoadModule('/src/lib/contrast.ts');
  const focus = await json('demo/indigo-focus.theme.json');
  assert(check(focus));
  assert.deepEqual(parseTheme(serializeTheme(focus)), focus);
  assert(checkThemeContrast(focus).every(row => row.pass));
  assert.equal(contrastRatio('#ffffff', '#000000'), 21);
  assert.equal(contrastRatio('#123456', '#123456'), 1);
  assert.throws(() => contrastRatio('blue', '#ffffff'));
  assert(contrastRatio('#777777', '#ffffff') < 4.5);
  assert(contrastRatio('#ffffff', '#767676') > 4.5);
  const probe = createTheme();
  probe.light.focus = '#ffffff';
  probe.dark.selected = probe.dark.selectedText = '#888888';
  const report = () => checkThemeContrast(probe);
  assert.equal(report().length, 28);
  assert.equal(report().find((x) => x.label === 'Focus').pass, false);
  const selected = () => report().find((x) => x.label === 'Selection' && x.side === 'dark');
  assert.equal(selected().ratio, contrastRatio(probe.dark.accent, probe.dark.onAccent));
  probe.dark.followAccent = false;
  assert.equal(selected().pass, false);
  probe.light.hover = '#000000';
  probe.states.hoverOpacity = 0.5;
  assert.equal(report()[1].background, '#7f7f7f');
  console.log('PASS contrast calculations');
  const { parseThemeArchive, serializeThemeArchive } = await server.ssrLoadModule(
    '/src/lib/themeArchive.ts',
  );
  const { createThemeStorage } = await server.ssrLoadModule('/src/lib/themeStorage.ts');
  const archive = parseThemeArchive(serializeThemeArchive([base, alt], base));
  assert.deepEqual(archive.themes, [base, alt]);
  assert.deepEqual(archive.draft, base);
  for (const bad of [
    null,
    base,
    { ...archive, version: 2 },
    { ...archive, draft: {} },
    { ...archive, themes: [base, {}] },
    { ...archive, themes: [base, { ...base, name: ' INDIGO ' }] },
  ]) {
    assert.throws(() => parseThemeArchive(JSON.stringify(bad)));
  }
  const data = new Map();
  let writes = Infinity;
  const storage = createThemeStorage({
    getItem: (k) => data.get(k) ?? null,
    removeItem: (k) => data.delete(k),
    setItem: (k, v) => {
      if (--writes === 0) throw Error('quota');
      data.set(k, v);
    },
  });
  storage.save({ ...base, mode: 'dark' });
  storage.writeDraft(alt);
  const before = new Map(data);
  writes = 3;
  assert.throws(
    () => storage.importArchive(archive, { replace: true, restoreDraft: true }),
    /quota/,
  );
  assert.deepEqual(data, before);
  assert.deepEqual(storage.importArchive(archive), { imported: 1, skipped: 1 });
  assert.deepEqual(storage.readDraft(), alt);
  console.log('PASS archive validation, merge and rollback');
  let count = 0;
  function verify(obj, expected) {
    assert.equal(check(obj), expected, JSON.stringify(check.errors));
    if (expected) {
      validateTheme(obj);
      assert.deepEqual(parseTheme(serializeTheme(obj)), obj);
    } else {
      assert.throws(() => validateTheme(obj));
      assert.throws(() => parseTheme(JSON.stringify(obj)));
      assert.throws(() => serializeTheme(obj));
    }
    count++;
  }
  verify(base, true);
  verify(alt, true);
  verify({ ...base, name: 'Океан 🌊' }, true);
  for (const bad of [
    false,
    null,
    'indigo',
    [],
    {},
    { ...base, name: ' ' },
    { ...base, name: 'a'.repeat(65) },
    { ...base, name: 'a\nb' },
    { ...base, mode: 'night' },
    { ...base, version: 2 },
    JSON.parse(JSON.stringify(base).replace('{"format"', '{"__proto__":{},"format"')),
  ])
    verify(bad, false);
  for (const [path, rule] of Object.entries(schema.properties)) {
    const missing = createTheme();
    delete missing[path];
    verify(missing, false);
    const shape = rule.$ref ? schema.definitions.palette : rule;
    if (!shape.properties) continue;
    const extra = createTheme();
    extra[path].other = false;
    verify(extra, false);
    for (const [key, field] of Object.entries(shape.properties)) {
      const absent = createTheme();
      delete absent[path][key];
      verify(absent, false);
      const change = (v, ok) => {
        const x = createTheme();
        x[path][key] = v;
        verify(x, ok);
      };
      change(null, false);
      if (field.$ref) {
        change('#fAE012', true);
        change('#fff', false);
        change('var(--accent)', false);
      }
      if (field.minimum !== undefined) {
        change(field.minimum, true);
        change(field.maximum, true);
        change(field.minimum - 1, false);
        change(field.maximum + 1, false);
        if (field.type === 'integer') change(field.minimum + 0.5, false);
      }
      if (field.enum) {
        for (const item of field.enum) change(item, true);
        change('other', false);
      }
    }
  }
  assert.throws(() => parseTheme('{'));
  assert.throws(() => parseTheme(' '.repeat(maxThemeBytes) + JSON.stringify(base)));
  assert.deepEqual(parseTheme('\uFEFF' + JSON.stringify(alt)), alt);
  assert.throws(() => parseTheme(JSON.stringify(base).replace('"size":16', '"size":1e999')));
  const copy = createTheme();
  copy.dark.text = '#112233';
  assert.deepEqual(createTheme(), base);
  console.log('PASS theme schema and runtime', count, 'cases');
} finally {
  await server.close();
}
