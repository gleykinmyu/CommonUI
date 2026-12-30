import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build, normalizePath } from 'vite';

async function measure(from) {
  const entry = normalizePath(resolve('tests/import-check.js'));
  const result = await build({
    logLevel: 'error',
    plugins: [{
      name: 'import-check',
      resolveId(id) { if (id === 'import-check') return entry; },
      load(id) {
        if (id === entry) return from;
      }
    }],
    build: { write: false, rollupOptions: { input: 'import-check' } }
  });
  const js = result.output.find(o => o.type === 'chunk');
  const css = result.output.find(o => o.fileName.endsWith('.css'));
  assert(css?.source.includes('--cui-on-accent'), 'Button styles missing');
  const sizes = [Buffer.byteLength(js.code), gzipSync(js.code).length, Buffer.byteLength(css.source)];
  console.log('Button import (JS, gzip JS, CSS)', sizes);
  return sizes;
}

const direct = await measure("import Button from '../src/lib/Button.svelte'; console.log(Button)");
const named = await measure("import {Button} from '@gleykinmyu/common-ui'; console.log(Button)");
assert.equal(named[0], direct[0], 'Unexpected JavaScript from unused components');
assert.equal(named[2], direct[2], 'Unexpected CSS from unused components');
