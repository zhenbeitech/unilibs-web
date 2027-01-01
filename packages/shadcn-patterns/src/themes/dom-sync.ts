import { getShadcnThemePack, type ShadcnThemeSettings } from './theme-packs';

export function resolveIsDarkMode(mode: ShadcnThemeSettings['themeMode']): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function syncShadcnThemeToDom(settings: ShadcnThemeSettings, isDarkMode: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  root.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  root.classList.toggle('dark', isDarkMode);
  root.setAttribute('data-ui-style', settings.uiStyle);
  root.setAttribute('data-radius', settings.radiusPreset);
  root.setAttribute('data-density', settings.density);
  root.setAttribute('data-surface-style', settings.surfaceStyle);
  root.setAttribute('data-content-width', settings.contentWidth);

  const pack = getShadcnThemePack(settings.uiStyle);
  if (settings.colorPrimary.toLowerCase() !== pack.defaults.colorPrimary.toLowerCase()) {
    root.style.setProperty('--primary', settings.colorPrimary);
    root.style.setProperty('--brand', settings.colorPrimary);
  } else {
    root.style.removeProperty('--primary');
    root.style.removeProperty('--brand');
  }
}
