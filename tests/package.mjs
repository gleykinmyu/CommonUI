import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

const read = name => readFileSync(name, 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
assert.equal(lock.version, pkg.version);
assert.equal(lock.packages[''].version, pkg.version);

function exportsOf(name) {
  const file = ts.createSourceFile(name, read(name), ts.ScriptTarget.Latest);
  const values = [], types = [], components = [];
  for (const stmt of file.statements.filter(ts.isExportDeclaration)) {
    assert(stmt.exportClause && ts.isNamedExports(stmt.exportClause), 'Use named exports');
    for (const item of stmt.exportClause.elements) {
      const key = item.name.text;
      (stmt.isTypeOnly || item.isTypeOnly ? types : values).push(key);
      if (item.propertyName?.text === 'default' && stmt.moduleSpecifier.text.endsWith('.svelte'))
        components.push(key+'.svelte');
    }
  }
  return {values: values.sort(), types: types.sort(), components: components.sort()};
}

const js = exportsOf('src/lib/index.js');
const dts = exportsOf('src/lib/index.d.ts');
assert.deepEqual(js.values, dts.values);
const guide = read('API.md');
for (const key of [...js.values,...dts.types]) assert(guide.includes('`'+key+'`'), 'Missing API entry '+key);

const lib = readdirSync('src/lib').sort();
assert.deepEqual(lib.filter(f=>f.endsWith('.svelte')), js.components);
for(const name of lib) assert(/^[A-Za-z0-9-]+(?:\.svelte)?(?:\.d)?\.(?:svelte|ts|js|css|json)$|^(?:theme-v1\.schema|indigo\.theme)\.json$/.test(name),name);
const expected = ['package.json','API.md','README.md','DESIGN.md','CHANGELOG.md',...lib.map(f=>'src/lib/'+f)].sort();
const [pack] = JSON.parse(execFileSync(process.execPath, [process.env.npm_execpath,
  'pack','--ignore-scripts','--dry-run','--json','--offline'],{encoding:'utf8'}));
assert.deepEqual(pack.files.map(f=>f.path).sort(),expected);
for(const path of Object.values(pkg.exports).flatMap(v=>typeof v==='string'?[v]:Object.values(v)))
  assert(expected.includes(path.replace(/^\.\//,'')),path);
console.log('PASS package',pkg.version,pack.entryCount,'files,',js.components.length,'components,',
  js.values.length,'runtime exports,',dts.types.length,'types');
