/** @import {JsonValue,SettingsView,SettingsAdapter,Settings,BrowserAdapter,Source} from './settingsTypes.js' */
/** @param {JsonValue} value */
function encode(value) {
  const json = JSON.stringify(value, (_, v) => {
    if (
      (typeof v === 'number' && !Number.isFinite(v)) ||
      ['function', 'undefined', 'symbol'].includes(typeof v)
    )
      throw Error('Invalid JSON setting');
    return v;
  });
  return json;
}
/** @template T
 * @param {Source} source
 * @param {(view:SettingsView)=>T} action
 */
function stage(source, action) {
  /** @type {Map<string,string|null>} */
  const changes = new Map();
  /** @param {string} k */
  const raw = (k) => (changes.has(k) ? (changes.get(k) ?? null) : source.read(k));
  const result = action({
    raw,
    get(k) {
      const value = raw(k);
      return value === null ? undefined : JSON.parse(value);
    },
    set(k, v) {
      changes.set(k, encode(v));
    },
    remove(k) {
      changes.set(k, null);
    },
    keys(prefix = '') {
      const names = new Set(source.keys());
      for (const [k, v] of changes)
        if (v === null) names.delete(k);
        else names.add(k);
      return [...names].filter((k) => k.startsWith(prefix)).sort();
    },
  });
  if (
    result &&
    typeof result === 'object' &&
    'then' in result &&
    typeof result.then === 'function'
  ) {
    Promise.resolve(result).catch(() => {});
    throw Error('Settings transactions must be synchronous');
  }
  return { changes, result };
}
/** Run ordered upgrades inside the caller's transaction.
 * @param {SettingsView} view
 * @param {string} versionKey
 * @param {readonly ((view: SettingsView)=>void)[]} steps
 */
export function migrateSettings(view, versionKey, steps) {
  const stored = view.get(versionKey);
  const from = stored === undefined ? 0 : stored;
  if (typeof from !== 'number' || !Number.isSafeInteger(from) || from < 0 || from > steps.length)
    throw Error('Unsupported settings version: ' + versionKey);
  for (let index = from; index < steps.length; index++) {
    const result = /** @type {unknown} */ (steps[index](view));
    if (result && typeof result === 'object' && 'then' in result) {
      Promise.resolve(result).catch(() => {});
      throw Error('Migrations must be synchronous');
    }
    view.set(versionKey, index + 1);
  }
  return steps.length;
}
/** @param {Storage} storage
 * @returns {BrowserAdapter} */
export function createBrowserAdapter(storage, namespace = 'commonui.v1') {
  if (!namespace.trim()) throw Error('Expected a storage namespace');
  const prefix = namespace + '.';
  /** @type {Source} */
  const source = {
    read: (key) => storage.getItem(prefix + key),
    keys() {
      const names = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(prefix)) names.push(key.slice(prefix.length));
      }
      return names;
    },
  };
  /** @param {string} k @param {string|null} v */
  function write(k, v) {
    if (v === null) storage.removeItem(prefix + k);
    else storage.setItem(prefix + k, v);
  }
  return {
    run(action) {
      const { changes, result } = stage(source, action);
      const batch = Array.from(changes, ([key, after]) => ({
        key,
        after,
        before: source.read(key),
      }));
      /** @param {typeof batch[number]} item */
      const delta = (item) => (item.after?.length ?? 0) - (item.before?.length ?? 0);
      batch.sort((a, b) => delta(a) - delta(b));
      let done = 0;
      try {
        for (const item of batch) {
          write(item.key, item.after);
          done++;
        }
      } catch (error) {
        let incomplete = false;
        for (let i = done - 1; i >= 0; i--) {
          try {
            write(batch[i].key, batch[i].before);
          } catch {
            incomplete = true;
          }
        }
        if (incomplete) throw Error('Rollback incomplete. Check local storage.');
        throw error;
      }
      return result;
    },
  };
}
/** @param {SettingsAdapter} adapter @returns {Settings} */
export function createSettings(adapter) {
  /** @template T @param {(view:SettingsView)=>T} action */
  async function transaction(action) {
    return adapter.run(action);
  }
  return {
    transaction,
    get: (key) => transaction((v) => v.get(key)),
    keys: (prefix = '') => transaction((v) => v.keys(prefix)),
    set: async (key, value) => {
      const copy = JSON.parse(encode(value));
      return transaction((v) => v.set(key, copy));
    },
    remove: (key) => transaction((v) => v.remove(key)),
  };
}
// One resource per namespace. Individual values stay serialized for lazy parsing.
/** @param {()=>Promise<{text:string|null, commit:(data:string)=>Promise<void>}>} load
 * @returns {SettingsAdapter} */
export function documentAdapter(load) {
  // Keep the queue on the adapter even when multiple bundles use the same instance.
  let tail = Promise.resolve();
  return {
    run(action) {
      const next = tail.then(async () => {
        const { text, commit } = await load();
        const values = new Map();
        if (text !== null) {
          const doc = JSON.parse(text);
          if (
            doc?.format !== 'commonui.settings' ||
            doc.version !== 1 ||
            !doc.values ||
            typeof doc.values !== 'object' ||
            Array.isArray(doc.values)
          )
            throw Error('Unsupported settings document');
          for (const [key, item] of Object.entries(doc.values)) {
            if (typeof item !== 'string') throw Error('Invalid settings entry');
            values.set(key, item);
          }
        }
        const { result, changes } = stage(
          { read: (k) => values.get(k) ?? null, keys: () => [...values.keys()] },
          action,
        );
        if (changes.size) {
          for (const [k, v] of changes)
            if (v === null) values.delete(k);
            else values.set(k, v);
          await commit(
            JSON.stringify({
              format: 'commonui.settings',
              version: 1,
              values: Object.fromEntries(values),
            }) + '\n',
          );
        }
        return result;
      });
      tail = next.then(
        () => {},
        () => {},
      );
      return next;
    },
  };
}
/** @param {string|URL} url @param {typeof fetch} [request] */
export function createHttpAdapter(url, request = globalThis.fetch) {
  return documentAdapter(async () => {
    const response = await request(url, { method: 'GET', cache: 'no-store' });
    const missing = response.status === 404;
    if (!missing && response.status !== 200) throw Error('Settings GET ' + response.status);
    const etag = response.headers.get('etag');
    const text = missing ? null : await response.text();
    return {
      text,
      async commit(body) {
        const headers = new Headers({ 'Content-Type': 'application/json' });
        if (missing) headers.set('If-None-Match', '*');
        else if (etag && /^"[^"]*"$/.test(etag)) headers.set('If-Match', etag);
        else throw Error('Settings writes require a strong ETag');
        const saved = await request(url, { method: 'PUT', headers, body });
        if (saved.status === 412 || saved.status === 409) throw Error('Settings changed on server');
        if (!saved.ok) throw Error('Settings PUT ' + saved.status);
      },
    };
  });
}
