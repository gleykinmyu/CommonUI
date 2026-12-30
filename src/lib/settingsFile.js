import { readFile, open, rename, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { documentAdapter } from './settings.js';
/** @param {string} filename */
export function createFileAdapter(filename) {
  const path = resolve(filename);
  async function read() {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
      throw error;
    }
  }
  return documentAdapter(async () => {
    const text = await read();
    return {
      text,
      async commit(data) {
        const lock = path + '.lock';
        const handle = await open(lock, 'wx', 0o600);
        try {
          if ((await read()) !== text) throw Error('Settings file changed');
          const temp = path + '.' + randomUUID() + '.tmp';
          const file = await open(temp, 'wx', 0o600);
          try {
            try {
              await file.writeFile(data);
              await file.sync();
            } finally {
              await file.close();
            }
            await rename(temp, path);
          } catch (error) {
            await unlink(temp).catch(() => {});
            throw error;
          }
        } finally {
          try {
            await handle.close();
          } finally {
            await unlink(lock);
          }
        }
      },
    };
  });
}
