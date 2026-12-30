import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const driver = spawn('/usr/bin/safaridriver', ['-p', '4444'], { stdio: 'inherit' });
let session = '';
async function call(path, data, method = data ? 'POST' : 'GET') {
  const res = await fetch('http://127.0.0.1:4444' + session + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(45000),
  });
  const { value } = await res.json();
  if (!res.ok) throw Error(path + ' ' + JSON.stringify(value));
  return value;
}
const execute = (script, ...args) => call('/execute/sync', { script, args });
const id = async (selector) => {
  const result = await call('/element', { using: 'css selector', value: selector });
  return result['element-6066-11e4-a52e-4f735466cecf'];
};
const click = async (selector) => call('/element/' + (await id(selector)) + '/click', {});
async function until(script) {
  for (let i = 0; i < 40; i++) {
    if (await execute('return ' + script)) return;
    await wait(150);
  }
  throw Error('Timed out: ' + script);
}
try {
  for (let n = 0; n < 40; n++) {
    try {
      await call('/status');
      break;
    } catch {
      await wait(250);
    }
  }
  const { sessionId, capabilities } = await call('/session', {
    capabilities: { alwaysMatch: { browserName: 'safari' } },
  });
  session = '/session/' + sessionId;
  console.log(
    'Native browser',
    capabilities.browserName,
    capabilities.browserVersion,
    capabilities.platformName,
  );
  const url = new URL('/demo/', server.resolvedUrls.local[0]).href;
  await call('/url', { url });
  await until("document.querySelectorAll('aside nav button').length===7");
  const labels = await execute(
    "return [...document.querySelectorAll('aside nav button')].map(b=>b.textContent.trim())",
  );
  const nav = (name) => 'aside nav button:nth-child(' + (labels.indexOf(name) + 1) + ')';
  for (const name of labels) {
    await click(nav(name));
    assert.equal(
      await execute(
        "return document.querySelector('aside nav [aria-current=page]').textContent.trim()",
      ),
      name,
    );
    assert(
      await execute('return document.documentElement.scrollWidth<=innerWidth'),
      'Overflow ' + name,
    );
    console.log('PASS', name);
  }
  await click(nav('Files'));
  const picker = await execute(
    "return [...document.querySelectorAll('main button')].find(b=>b.textContent.trim().startsWith('Open document'))",
  );
  await call('/element/' + picker['element-6066-11e4-a52e-4f735466cecf'] + '/click', {});
  await until("document.querySelector('dialog[open] li input[type=checkbox]')");
  await click('dialog[open] li input[type=checkbox]');
  assert.equal(
    await execute("return document.querySelectorAll('dialog[open] li input:checked').length"),
    1,
  );
  await call('/actions', {
    actions: [
      {
        type: 'key',
        id: 'kbd',
        actions: [
          { type: 'keyDown', value: '\uE00C' },
          { type: 'keyUp', value: '\uE00C' },
        ],
      },
    ],
  });
  await until("!document.querySelector('dialog[open]')");
  await until("document.activeElement.textContent.trim().startsWith('Open document')");
  console.log('PASS picker, Escape and focus restoration');
  await click(nav('Theme'));
  await click('.heading button');
  await until("document.querySelector('[data-cui-theme]').dataset.mode==='dark'");
  await until("JSON.parse(localStorage.getItem('commonui.demo.v1.draft'))?.mode==='dark'");
  await call('/refresh', {});
  await until("document.querySelector('[data-cui-theme]')?.dataset.mode==='dark'");
  console.log('PASS theme persistence');
} finally {
  try {
    if (session) await call('', undefined, 'DELETE');
  } finally {
    driver.kill();
    await server.close();
  }
}
