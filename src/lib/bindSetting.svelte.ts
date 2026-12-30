import type { JsonValue, SettingsAdapter, SettingsView } from './settingsTypes.js';

class SettingConflict extends Error {}
type Options = {
  delay?: number;
  validate?: (value: unknown) => void;
  prepare?: (view: SettingsView) => void;
};
type Status =
  | 'offline'
  | 'loading'
  | 'ready'
  | 'restored'
  | 'unreadable'
  | 'pending'
  | 'saving'
  | 'saved'
  | 'invalid'
  | 'error'
  | 'conflict'
  | 'blocked';

// Create during Svelte component initialization. Keep the last valid snapshot
// separate from the live proxy, which may be temporarily invalid while editing.
export function bindSetting<T extends JsonValue>(
  adapter: SettingsAdapter | null,
  key: string,
  initial: T,
  options: Options = {},
) {
  const { delay = 350, prepare, validate } = options;
  if (!Number.isFinite(delay) || delay < 0) throw Error('Invalid save delay');
  let value = $state<T>(initial);
  let status = $state<Status>(adapter ? 'loading' : 'offline');
  let error = $state.raw<unknown>();
  let last = JSON.stringify(initial);
  let baseline: string | null = null;
  let pending: T | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let revision = 0;
  let loading = !!adapter;
  let blocked = false;
  let invalid = false;
  let active: Promise<void> | undefined;

  function capture() {
    if (!adapter || blocked) return;
    try {
      const json = JSON.stringify(value, (_, v) => {
        if ((typeof v === 'number' && !Number.isFinite(v)) || typeof v === 'undefined')
          throw Error('Invalid JSON');
        return v;
      });
      if (json === last && !invalid) return;
      const next = JSON.parse(json);
      validate?.(next);
      pending = next;
      last = json;
      invalid = false;
      error = undefined;
      revision++;
      status = 'pending';
      clearTimeout(timer);
      if (!loading) timer = setTimeout(save, delay);
    } catch (e) {
      invalid = true;
      status = 'invalid';
      error = e;
    }
  }
  function save() {
    clearTimeout(timer);
    if (!adapter || blocked || loading || pending === undefined) return active;
    const snapshot = pending;
    pending = undefined;
    const token = revision;
    if (!invalid) status = 'saving';
    const encoded = JSON.stringify(snapshot);
    function finish() {
      baseline = encoded;
      if (token === revision && !invalid) {
        status = 'saved';
        error = undefined;
      }
    }
    function fail(e: unknown) {
      if (token !== revision) return;
      pending = snapshot;
      error = e;
      if (!invalid) status = e instanceof SettingConflict ? 'conflict' : 'error';
    }
    try {
      const result = adapter.run((view) => {
        prepare?.(view);
        const current = view.raw(key);
        if (current === encoded) return;
        if (current !== baseline) throw new SettingConflict('Setting changed since loading');
        view.set(key, snapshot);
      });
      if (result instanceof Promise) active = result.then(finish, fail);
      else finish();
    } catch (e) {
      fail(e);
    }
    return active;
  }
  function loaded(raw: string | null) {
    baseline = raw;
    loading = false;
    capture();
    if (pending !== undefined) {
      timer = setTimeout(save, delay);
      return;
    }
    if (invalid) return;
    if (raw === null) {
      status = 'ready';
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      validate?.(parsed);
      value = parsed;
      last = JSON.stringify(parsed);
      status = 'restored';
    } catch (e) {
      error = e;
      status = 'unreadable';
    }
  }
  function failed(e: unknown) {
    loading = false;
    blocked = true;
    status = 'blocked';
    error = e;
  }
  let ready: Promise<void> = Promise.resolve();
  if (adapter) {
    try {
      const data = adapter.run((view) => {
        prepare?.(view);
        return view.raw(key);
      });
      if (data instanceof Promise) ready = data.then(loaded, failed);
      else loaded(data);
    } catch (e) {
      failed(e);
    }
  }
  async function flush() {
    capture();
    if (loading) await ready;
    await save();
    return (
      !blocked &&
      !!adapter &&
      !invalid &&
      pending === undefined &&
      status !== 'unreadable' &&
      status !== 'saving'
    );
  }
  // Serializing in the effect observes nested edits as well as replacements.
  $effect(capture);
  $effect(() => {
    const hide = () => {
      void flush();
    };
    const visibility = () => {
      if (document.hidden) hide();
    };
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('pagehide', hide);
      document.removeEventListener('visibilitychange', visibility);
      hide();
    };
  });
  return {
    get value() {
      return value;
    },
    set value(next: T) {
      value = next;
    },
    get status() {
      return status;
    },
    get error() {
      return error;
    },
    ready,
    flush,
  };
}
