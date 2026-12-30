export type JsonValue =
  null | boolean | string | number | JsonValue[] | { [key: string]: JsonValue };
export type Source = { read(key: string): string | null; keys(): string[] };

export type SettingsView = {
  get(key: string): JsonValue | undefined;
  set(key: string, value: JsonValue): void;
  remove(key: string): void;
  keys(prefix?: string): string[];
  raw(key: string): string | null;
};
export type Action<T> = (view: SettingsView) => T;
export interface SettingsAdapter {
  run<T>(action: Action<T>): T | Promise<T>;
}

export interface BrowserAdapter {
  run<T>(action: Action<T>): T;
}
export interface Settings {
  get(key: string): Promise<JsonValue | undefined>;
  set(key: string, value: JsonValue): Promise<void>;
  keys(prefix?: string): Promise<string[]>;
  remove(key: string): Promise<void>;
  transaction<T>(action: Action<T>): Promise<T>;
}
