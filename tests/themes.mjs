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
  const alt = await json('demo/lagoon.theme.json');
  assert.deepEqual(base, await json('src/lib/indigo.theme.json'));
  const { contrastRatio, checkThemeContrast } = await server.ssrLoadModule('/src/lib/contrast.ts');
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
