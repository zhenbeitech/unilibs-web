import { defaultSettings, type ThemeSettings } from '@zhenbei/unilibs-web-utils';

export type {
  LayoutScrollMode,
  ThemeMode,
  NavTheme,
  LayoutMode,
  ContentWidth,
  BuiltinThemePackId,
  UiStyleId,
  UiDensity,
  UiRadiusPreset,
  UiSurfaceStyle,
  ThemePackSurfacePalette,
  ThemePack,
  PortableThemeProfile,
  UiStylePreset,
  ThemeSettings,
  ThemePreferenceSettings,
  LayoutPreferenceSettings,
  DisplayPreferenceSettings,
} from '@zhenbei/unilibs-web-utils';
export { THEME_SETTINGS_STORAGE_VERSION, THEME_COLOR_PRESETS, MODERN_COLOR_PRESETS, UI_STYLE_PRESETS } from '@zhenbei/unilibs-web-utils';

/** A console starts compact. Lightweight browser clients keep their own density. */
export function createDefaultSettings(primaryColor: string): ThemeSettings {
  return { ...defaultSettings, colorPrimary: primaryColor, compactAlgorithm: true };
}
