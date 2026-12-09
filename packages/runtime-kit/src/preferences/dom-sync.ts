import { UI_STYLE_PRESETS } from './schema';
import type { DisplayPreferenceSettings, UiStyleId } from './schema';

export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'light';
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * 主题偏好 → document 根节点同步（dataset / colorScheme / 滤镜 / 风格作用域）。
 *
 * uiStyle（2026-10-12 theme-abstraction 设计）：非 classic 挂预设的 cssScope
 * dataset（airy.css 的 `data-ui-style='airy'` 与 `.theme-scope-airy` 双作用域
 * 选择器吃它），classic 或查无预设时删除——dataset 只认 kit 注册表的声明。
 */
export function applyDocumentTheme(
  displaySettings: DisplayPreferenceSettings,
  compactAlgorithm: boolean,
  resolvedThemeMode: 'light' | 'dark',
  uiStyle: UiStyleId = 'classic',
): void {
  if (typeof document === 'undefined') {
    return;
  }

  const html = document.documentElement;

  html.dataset.theme = resolvedThemeMode;
  html.style.colorScheme = resolvedThemeMode;
  html.classList.toggle('compact-mode', compactAlgorithm);

  const uiStylePreset = UI_STYLE_PRESETS.find((candidate) => candidate.id === uiStyle);

  if (uiStylePreset?.cssScope) {
    html.dataset.uiStyle = uiStylePreset.cssScope;
  } else {
    delete html.dataset.uiStyle;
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
