import type { DisplayPreferenceSettings } from './schema.js';

export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyDocumentTheme(displaySettings: DisplayPreferenceSettings, compactAlgorithm: boolean, resolvedThemeMode: 'light' | 'dark'): void {
  if (typeof document === 'undefined') {
    return;
  }

  const html = document.documentElement;

  html.dataset.theme = resolvedThemeMode;
  html.style.colorScheme = resolvedThemeMode;
  html.classList.toggle('compact-mode', compactAlgorithm);

  if (displaySettings.grayMode) {
    html.style.filter = 'grayscale(1)';
    return;
  }

  if (displaySettings.colorWeak) {
    html.style.filter = 'invert(80%) hue-rotate(180deg)';
    return;
  }

  html.style.filter = '';
}
