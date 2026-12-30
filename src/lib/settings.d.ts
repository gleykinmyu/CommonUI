import type {BrowserAdapter, SettingsAdapter, Settings} from './settingsTypes.js';
export type {BrowserAdapter, SettingsAdapter, Settings, SettingsView, JsonValue} from './settingsTypes.js';

export function createBrowserAdapter(storage: Storage, namespace?: string): BrowserAdapter;
export function createSettings(adapter: SettingsAdapter): Settings;
export function createHttpAdapter(url: string | URL, request?: typeof fetch): SettingsAdapter;
export function documentAdapter(load: () => Promise<{
  text: string | null;
  commit: (data: string) => Promise<void>;
}>): SettingsAdapter;
