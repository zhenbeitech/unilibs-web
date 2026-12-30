import { UI_STYLE_PRESETS } from './schema';
import type { ContentWidth, DisplayPreferenceSettings, ThemePack, UiDensity, UiStyleId, UiSurfaceStyle } from './schema';

export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * 主题偏好 → document 根节点同步（dataset / colorScheme / 滤镜 / 风格与材质作用域）。
 *
 * - Legacy 模式（未传 themePacks）：仅按 UI_STYLE_PRESETS 维护 data-ui-style，
 *   不写 data-surface-style / data-density，存量宿主零变化。
 * - ThemePack 模式（传入 themePacks）：同步 data-ui-style（来自 pack.cssScope）、
 *   data-surface-style 与 data-density，驱动 theme-packs.css 轻量形制层。
 */
export function applyDocumentTheme(
  displaySettings: DisplayPreferenceSettings,
  compactAlgorithm: boolean,
  resolvedThemeMode: 'light' | 'dark',
  uiStyle: UiStyleId = 'classic',
  options?: {
    contentWidth?: ContentWidth;
    themePacks?: ReadonlyArray<ThemePack>;
    surfaceStyle?: UiSurfaceStyle;
    density?: UiDensity;
  },
): void {
  if (typeof document === 'undefined') {
    return;
  }

  const html = document.documentElement;

  html.dataset.theme = resolvedThemeMode;
  html.dataset.contentWidth = options?.contentWidth === 'Fixed' ? 'fixed' : 'fluid';
  html.style.colorScheme = resolvedThemeMode;
  html.classList.toggle('compact-mode', compactAlgorithm);

  if (options?.themePacks) {
    const pack = options.themePacks.find((candidate) => candidate.id === uiStyle);
    if (pack?.cssScope) {
      html.dataset.uiStyle = pack.cssScope;
    } else {
      delete html.dataset.uiStyle;
    }

    const effectiveSurface = options.surfaceStyle ?? pack?.defaults.surfaceStyle;
    if (effectiveSurface) {
      html.dataset.surfaceStyle = effectiveSurface;
    } else {
      delete html.dataset.surfaceStyle;
    }

    const effectiveDensity = options.density ?? pack?.defaults.density;
    if (effectiveDensity) {
      html.dataset.density = effectiveDensity;
    } else {
      delete html.dataset.density;
    }
  } else {
    const uiStylePreset = UI_STYLE_PRESETS.find((candidate) => candidate.id === uiStyle);

    if (uiStylePreset?.cssScope) {
      html.dataset.uiStyle = uiStylePreset.cssScope;
    } else {
      delete html.dataset.uiStyle;
    }
  }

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
