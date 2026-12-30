import { chromium, firefox, webkit } from 'playwright-core';
export async function launch() {
  const engine = process.env.ENGINE || 'chromium';
  const type = { chromium, firefox, webkit }[engine];
  if (!type) throw Error('Unknown ENGINE: ' + engine);
  const browser = await type.launch(
    process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : type === chromium
        ? { channel: process.env.BROWSER_CHANNEL || 'msedge' }
        : {},
  );
  console.log(engine, browser.version());
  return browser;
}
