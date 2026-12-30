import type { JsonValue, SettingsAdapter, SettingsView } from './settingsTypes.js';

type Options = {
  delay?: number;
  validate?: (value: unknown) => void;
  prepare?: (view: SettingsView, phase: 'read' | 'write') => void;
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

interface Binding<T> {
  value: T;
  readonly status: Status;
  readonly error: unknown;
  readonly ready: Promise<void>;
  flush(): Promise<boolean>;
}
type Adapter = SettingsAdapter | null;
// Widen inferred scalar defaults. Explicit generic arguments keep literal unions.
export function bindSetting(
  adapter: Adapter,
  key: string,
  initial: number,
  options?: Options,
): Binding<number>;
export function bindSetting(
  adapter: Adapter,
  key: string,
  initial: string,
  options?: Options,
): Binding<string>;
export function bindSetting(
  adapter: Adapter,
  key: string,
  initial: boolean,
  options?: Options,
): Binding<boolean>;
export function bindSetting<T extends JsonValue>(
  adapter: Adapter,
  key: string,
  initial: T,
  options?: Options,
): Binding<T>;
