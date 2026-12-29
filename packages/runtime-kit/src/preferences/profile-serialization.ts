/**
 * 可移植主题配置序列化与安全校验（@zhenbei/unilibs-runtime-kit · preferences）
 *
 * 将用户主题配置导出为纯净 JSON（剥离个人辅助显示/滚动状态），并在导入时按严格
 * 白名单与十六进制色值正则防御非法输入或 CSS 注入，供主题工作台与未来租户主题接口共用。
 */

import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { NavTheme, PortableThemeProfile, ThemeMode, ThemeSettings, UiDensity, UiRadiusPreset, UiSurfaceStyle } from './schema';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const PACK_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const VALID_THEME_MODES: ReadonlySet<string> = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_DENSITIES: ReadonlySet<string> = new Set<UiDensity>(['compact', 'comfortable', 'spacious']);
const VALID_RADII: ReadonlySet<string> = new Set<UiRadiusPreset>(['sharp', 'medium', 'round']);
const VALID_SURFACES: ReadonlySet<string> = new Set<UiSurfaceStyle>(['bordered', 'elevated', 'minimal']);
const VALID_NAV_THEMES: ReadonlySet<string> = new Set<NavTheme>(['light', 'dark']);
const VALID_NAV_LAYOUTS: ReadonlySet<string> = new Set<NavLayoutMode>(['classic', 'mixed', 'top', 'rail', 'workspace']);

export interface ParseThemeProfileOptions {
  allowedPackIds?: ReadonlyArray<string>;
  allowedNavLayouts?: ReadonlyArray<NavLayoutMode>;
}

export function exportThemeProfile(settings: ThemeSettings): PortableThemeProfile {
  const density: UiDensity = settings.density ?? (settings.compactAlgorithm ? 'compact' : 'comfortable');

  return {
    schemaVersion: 1,
    uiStyle: settings.uiStyle ?? 'classic',
    themeMode: settings.themeMode,
    colorPrimary: settings.colorPrimary,
    density,
    radiusPreset: settings.radiusPreset ?? 'medium',
    surfaceStyle: settings.surfaceStyle ?? 'bordered',
    navTheme: settings.navTheme,
    navLayout: settings.navLayout,
  };
}

export function parseThemeProfile(raw: string | unknown, options: ParseThemeProfileOptions = {}): PortableThemeProfile | null {
  let candidate: unknown = raw;

  if (typeof raw === 'string') {
    try {
      candidate = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return null;
  }

  const record = candidate as Record<string, unknown>;

  if (record.schemaVersion !== undefined && record.schemaVersion !== 1) {
    return null;
  }

  const profile: PortableThemeProfile = { schemaVersion: 1 };
  let hasAnyValidField = false;

  if (record.uiStyle !== undefined) {
    if (typeof record.uiStyle !== 'string') {
      return null;
    }
    const normalizedStyle = record.uiStyle.trim();
    if (!normalizedStyle || !PACK_ID_RE.test(normalizedStyle)) {
      return null;
    }
    if (options.allowedPackIds && !options.allowedPackIds.includes(normalizedStyle)) {
      return null;
    }
    profile.uiStyle = normalizedStyle;
    hasAnyValidField = true;
  }

  if (record.themeMode !== undefined) {
    if (typeof record.themeMode !== 'string' || !VALID_THEME_MODES.has(record.themeMode)) {
      return null;
    }
    profile.themeMode = record.themeMode as ThemeMode;
    hasAnyValidField = true;
  }

  if (record.colorPrimary !== undefined) {
    if (typeof record.colorPrimary !== 'string' || !HEX_COLOR_RE.test(record.colorPrimary.trim())) {
      return null;
    }
    profile.colorPrimary = record.colorPrimary.trim();
    hasAnyValidField = true;
  }

  if (record.density !== undefined) {
    if (typeof record.density !== 'string' || !VALID_DENSITIES.has(record.density)) {
      return null;
    }
    profile.density = record.density as UiDensity;
    hasAnyValidField = true;
  }

  if (record.radiusPreset !== undefined) {
    if (typeof record.radiusPreset !== 'string' || !VALID_RADII.has(record.radiusPreset)) {
      return null;
    }
    profile.radiusPreset = record.radiusPreset as UiRadiusPreset;
    hasAnyValidField = true;
  }

  if (record.surfaceStyle !== undefined) {
    if (typeof record.surfaceStyle !== 'string' || !VALID_SURFACES.has(record.surfaceStyle)) {
      return null;
    }
    profile.surfaceStyle = record.surfaceStyle as UiSurfaceStyle;
    hasAnyValidField = true;
  }

  if (record.navTheme !== undefined) {
    if (typeof record.navTheme !== 'string' || !VALID_NAV_THEMES.has(record.navTheme)) {
      return null;
    }
    profile.navTheme = record.navTheme as NavTheme;
    hasAnyValidField = true;
  }

  if (record.navLayout !== undefined) {
    if (typeof record.navLayout === 'string' && VALID_NAV_LAYOUTS.has(record.navLayout)) {
      const navLayout = record.navLayout as NavLayoutMode;
      if (!options.allowedNavLayouts || options.allowedNavLayouts.includes(navLayout)) {
        profile.navLayout = navLayout;
        hasAnyValidField = true;
      }
    } else {
      return null;
    }
  }

  return hasAnyValidField ? profile : null;
}
