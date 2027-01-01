import { coerceShadcnThemeSettings, DEFAULT_SHADCN_THEME_SETTINGS, type ShadcnThemeSettings } from './theme-packs';

export function readShadcnThemeSettings(
  storageKey: string,
  defaults: ShadcnThemeSettings = DEFAULT_SHADCN_THEME_SETTINGS,
): ShadcnThemeSettings {
  if (typeof window === 'undefined') return { ...defaults };
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return { ...defaults };
    return coerceShadcnThemeSettings(JSON.parse(raw), defaults);
  } catch {
    return { ...defaults };
  }
}

export function writeShadcnThemeSettings(storageKey: string, settings: ShadcnThemeSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
