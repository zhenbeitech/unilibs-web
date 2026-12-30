import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { PerModeLayoutState } from '../stores/layout-store';
import type { DisplayPreferenceSettings, LayoutPreferenceSettings, ThemePreferenceSettings, ThemeSettings } from './schema';

/** The same document is used for local storage and import/export. No transient UI or session data. */
export interface ConsolePreferences<Shell extends string = string> {
  schemaVersion: 1;
  appearance: Required<Omit<ThemePreferenceSettings, 'compactAlgorithm'>>;
  layout: Omit<LayoutPreferenceSettings, 'layout'> & { shellMode: Shell; perMode: PerModeLayoutState };
  display: DisplayPreferenceSettings;
}

export interface ConsolePreferencesOptions<Shell extends string> {
  storageKey: string;
  defaults: ThemeSettings;
  shellModes: readonly Shell[];
  defaultShellMode: NoInfer<Shell>;
  allowedPackIds: readonly string[];
  allowedNavLayouts?: readonly NavLayoutMode[];
}

export type PreferenceStorageStatus = 'ready' | 'memory-only' | 'invalid' | 'unsupported';
export type ThemeUpdate = ThemeSettings | ((previous: ThemeSettings) => ThemeSettings);

type Guard<T> = (value: unknown) => value is T;
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function shape<T extends object>(fields: { [K in keyof T]-?: Guard<T[K]> }): Guard<T> {
  const keys = Object.keys(fields) as Array<keyof T & string>;
  return (value): value is T => record(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key) && fields[key](value[key]));
}
function oneOf<const T extends string>(values: readonly T[]): Guard<T> {
  const supported = new Set<string>(values);
  return (value): value is T => typeof value === 'string' && supported.has(value);
}
const bool: Guard<boolean> = (value): value is boolean => typeof value === 'boolean';
const color: Guard<string> = (value): value is string => typeof value === 'string' && /^#(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(value);
const modes: readonly NavLayoutMode[] = ['classic', 'mixed', 'top', 'rail', 'workspace'];

function validator<S extends string>(options: ConsolePreferencesOptions<S>) {
  return shape<ConsolePreferences<S>>({
    schemaVersion: (v): v is 1 => v === 1,
    appearance: shape<ConsolePreferences['appearance']>({
      uiStyle: oneOf(options.allowedPackIds),
      themeMode: oneOf(['system', 'dark', 'light']),
      colorPrimary: color,
      density: oneOf(['compact', 'comfortable', 'spacious']),
      surfaceStyle: oneOf(['bordered', 'elevated', 'minimal']),
      radiusPreset: oneOf(['sharp', 'medium', 'round']),
    }),
    layout: shape<ConsolePreferences<S>['layout']>({
      shellMode: oneOf(options.shellModes),
      navLayout: oneOf(options.allowedNavLayouts ?? modes),
      navTheme: oneOf(['light', 'dark']),
      contentWidth: oneOf(['Fixed', 'Fluid']),
      scrollMode: oneOf(['page', 'viewport']),
      fixedHeader: bool,
      fixSidebar: bool,
      perMode: shape<PerModeLayoutState>({
        classic: shape({ collapse: bool }),
        mixed: shape({ collapse: bool }),
        top: shape<Record<string, never>>({}),
        rail: shape({ docked: bool }),
        workspace: shape({ hidden: bool }),
      }),
    }),
    display: shape<DisplayPreferenceSettings>({ grayMode: bool, colorWeak: bool }),
  });
}

function fromTheme<S extends string>(settings: ThemeSettings, shellMode: S, perMode: PerModeLayoutState): ConsolePreferences<S> {
  const { themeMode, colorPrimary, navLayout, navTheme, contentWidth, scrollMode, fixedHeader, fixSidebar, grayMode, colorWeak } = settings;
  return {
    schemaVersion: 1,
    appearance: {
      uiStyle: settings.uiStyle ?? 'classic',
      themeMode,
      colorPrimary,
      density: settings.density ?? (settings.compactAlgorithm ? 'compact' : 'comfortable'),
      radiusPreset: settings.radiusPreset ?? 'medium',
      surfaceStyle: settings.surfaceStyle ?? 'bordered',
    },
    layout: { shellMode, navLayout, navTheme, contentWidth, scrollMode, fixedHeader, fixSidebar, perMode },
    display: { grayMode, colorWeak },
  };
}

function toTheme({ appearance, layout, display }: ConsolePreferences): ThemeSettings {
  const { navLayout, navTheme, contentWidth, scrollMode, fixedHeader, fixSidebar } = layout;
  return Object.freeze({
    ...appearance,
    ...display,
    compactAlgorithm: appearance.density === 'compact',
    layout: navLayout === 'mixed' ? 'mix' : navLayout === 'top' ? 'top' : 'side',
    navLayout,
    navTheme,
    contentWidth,
    scrollMode,
    fixedHeader,
    fixSidebar,
  });
}

function freeze<T>(value: T): T {
  if (record(value) && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

/** One instance per application. Writes are synchronous so closing the tab cannot drop a pending edit. */
export function createConsolePreferences<const S extends string>(options: ConsolePreferencesOptions<S>) {
  const { storageKey } = options;
  const valid = validator(options);
  const defaults = freeze(
    fromTheme(options.defaults, options.defaultShellMode, {
      classic: { collapse: false },
      mixed: { collapse: false },
      top: {},
      rail: { docked: true },
      workspace: { hidden: false },
    }),
  );
  if (!storageKey.trim() || !valid(defaults)) throw new Error('Invalid console preference defaults');
  const defaultTheme = toTheme(defaults);
  const listeners = new Set<() => void>();
  let profile = defaults;
  let theme = defaultTheme;
  let status: PreferenceStorageStatus = 'ready';
  let lastRaw: string | null = null;

  function parse(raw: string): ConsolePreferences<S> | 'unsupported' | 'invalid' {
    try {
      const value: unknown = JSON.parse(raw);
      if (record(value) && typeof value.schemaVersion === 'number' && value.schemaVersion !== 1) return 'unsupported';
      return valid(value) ? value : 'invalid';
    } catch {
      return 'invalid';
    }
  }

  function accept(next: ConsolePreferences<S>) {
    if (profile !== next) {
      profile = freeze(next);
      theme = toTheme(profile);
    }
  }

  function read() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === lastRaw) return;
      lastRaw = raw;
      const value = raw === null ? defaults : parse(raw);
      status = typeof value === 'string' ? value : 'ready';
      accept(typeof value === 'string' ? defaults : value);
    } catch {
      status = 'memory-only';
    }
  }

  function notify() {
    for (const listener of listeners) listener();
  }

  function refresh() {
    const previous = profile;
    const oldStatus = status;
    read();
    if (previous !== profile || oldStatus !== status) notify();
  }

  // Read the current key instead of replaying a potentially stale event payload.
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) refresh();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (listeners.size === 1 && typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
      window.addEventListener('pageshow', refresh);
      refresh();
    }
    return () => {
      listeners.delete(listener);
      if (!listeners.size && typeof window !== 'undefined') {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('pageshow', refresh);
      }
    };
  }

  function commit(change: (current: ConsolePreferences<S>) => ConsolePreferences<S>) {
    const previous = profile;
    const oldStatus = status;
    read();
    const next = change(profile);
    if (!valid(next)) throw new TypeError('Invalid console preferences');
    const raw = JSON.stringify(next);
    if (status !== 'ready' || raw !== lastRaw) {
      accept(next);
      if (status !== 'unsupported') {
        try {
          window.localStorage.setItem(storageKey, raw);
          lastRaw = raw;
          status = 'ready';
        } catch {
          status = 'memory-only';
        }
      }
    }
    if (previous !== profile || oldStatus !== status) notify();
  }

  read();
  return {
    supportsShell: (mode: string) => options.shellModes.some(value => value === mode),
    supportsLayout: (mode: NavLayoutMode) => (options.allowedNavLayouts ?? modes).includes(mode),
    supportsPack: (id: string) => options.allowedPackIds.includes(id),
    subscribe,
    getSnapshot: () => profile,
    getServerSnapshot: () => defaults,
    getStatus: () => status,
    getThemeSnapshot: () => theme,
    getServerThemeSnapshot: () => defaultTheme,
    updateTheme(update: ThemeUpdate) {
      commit(({ layout }) => fromTheme(typeof update === 'function' ? update(theme) : update, layout.shellMode, layout.perMode));
    },
    setNavigation(shellMode: S, navLayout?: NavLayoutMode) {
      commit((current) => ({ ...current, layout: { ...current.layout, shellMode, navLayout: navLayout ?? current.layout.navLayout } }));
    },
    updatePerMode(update: (current: PerModeLayoutState) => PerModeLayoutState) {
      commit((current) => ({ ...current, layout: { ...current.layout, perMode: update(current.layout.perMode) } }));
    },
    importJSON(raw: string): boolean {
      const parsed = parse(raw);
      if (typeof parsed === 'string') return false;
      commit(() => parsed);
      return true;
    },
    reset: () => commit(() => defaults),
  };
}

export type ConsolePreferenceStore = ReturnType<typeof createConsolePreferences>;
