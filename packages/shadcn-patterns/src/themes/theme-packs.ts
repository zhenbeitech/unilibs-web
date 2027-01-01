import type { ThemeMode, UiDensity, UiRadiusPreset, UiSurfaceStyle } from '@zhenbei/unilibs-web-utils';

export type ShadcnUiStyleId = 'supabase' | 'linear' | 'clerk' | 'stripe';
export type ShadcnNavLayoutMode = 'supabase-studio' | 'classic-sidebar' | 'dual-rail' | 'studio-top';

export interface ShadcnThemePack {
  id: ShadcnUiStyleId;
  name: string;
  tagline: string;
  description: string;
  defaults: {
    colorPrimary: string;
    radiusPreset: UiRadiusPreset;
    density: UiDensity;
    surfaceStyle: UiSurfaceStyle;
  };
  radiusLabels: Record<UiRadiusPreset, string>;
}

export const SUPABASE_THEME_PACK: ShadcnThemePack = {
  id: 'supabase',
  name: 'Supabase Studio',
  tagline: '0° 中性灰 + 翡翠绿极简工程风',
  description: '高对比中性灰画布、1px 锐利细线、全宽实色顶栏与无阴影平铺卡片。',
  defaults: {
    colorPrimary: '#3ecf8e',
    radiusPreset: 'medium',
    density: 'comfortable',
    surfaceStyle: 'bordered',
  },
  radiusLabels: {
    sharp: '锐利 (4px)',
    medium: '适中 (6px)',
    round: '圆润 (10px)',
  },
};

export const LINEAR_THEME_PACK: ShadcnThemePack = {
  id: 'linear',
  name: '极简黑白',
  tagline: 'Linear / Vercel 高反差极简风',
  description: '高反差黑白主色、锐利边框与极低视觉噪音。',
  defaults: {
    colorPrimary: '#18181b',
    radiusPreset: 'sharp',
    density: 'comfortable',
    surfaceStyle: 'bordered',
  },
  radiusLabels: {
    sharp: '锐利 (4px)',
    medium: '适中 (6px)',
    round: '圆润 (10px)',
  },
};

export const CLERK_THEME_PACK: ShadcnThemePack = {
  id: 'clerk',
  name: '现代靛紫',
  tagline: 'Clerk / WorkOS 精致悬浮风',
  description: '冷灰外框、柔和层次与现代 SaaS 靛紫主色。',
  defaults: {
    colorPrimary: '#6c47ff',
    radiusPreset: 'medium',
    density: 'comfortable',
    surfaceStyle: 'elevated',
  },
  radiusLabels: {
    sharp: '锐利 (4px)',
    medium: '适中 (8px)',
    round: '圆润 (12px)',
  },
};

export const STRIPE_THEME_PACK: ShadcnThemePack = {
  id: 'stripe',
  name: '精致微光',
  tagline: 'Stripe / Raycast 蓝灰景深风',
  description: '微蓝灰景深与细腻分层卡片质感。',
  defaults: {
    colorPrimary: '#635bff',
    radiusPreset: 'round',
    density: 'spacious',
    surfaceStyle: 'elevated',
  },
  radiusLabels: {
    sharp: '锐利 (6px)',
    medium: '适中 (10px)',
    round: '圆润 (14px)',
  },
};

export const SHADCN_THEME_PACKS: ReadonlyArray<ShadcnThemePack> = [
  SUPABASE_THEME_PACK,
  LINEAR_THEME_PACK,
  CLERK_THEME_PACK,
  STRIPE_THEME_PACK,
];

export interface ShadcnThemeSettings {
  uiStyle: ShadcnUiStyleId;
  themeMode: ThemeMode;
  colorPrimary: string;
  radiusPreset: UiRadiusPreset;
  density: UiDensity;
  surfaceStyle: UiSurfaceStyle;
  navLayout: ShadcnNavLayoutMode;
  contentWidth: 'fluid' | 'fixed';
}

export const DEFAULT_SHADCN_THEME_SETTINGS: ShadcnThemeSettings = {
  uiStyle: 'supabase',
  themeMode: 'system',
  colorPrimary: SUPABASE_THEME_PACK.defaults.colorPrimary,
  radiusPreset: SUPABASE_THEME_PACK.defaults.radiusPreset,
  density: SUPABASE_THEME_PACK.defaults.density,
  surfaceStyle: SUPABASE_THEME_PACK.defaults.surfaceStyle,
  navLayout: 'supabase-studio',
  contentWidth: 'fluid',
};

const VALID_PACK_IDS = new Set<string>(SHADCN_THEME_PACKS.map((p) => p.id));
const VALID_LAYOUTS = new Set<string>(['supabase-studio', 'classic-sidebar', 'dual-rail', 'studio-top']);
const VALID_MODES = new Set<string>(['light', 'dark', 'system']);
const VALID_RADII = new Set<string>(['sharp', 'medium', 'round']);
const VALID_DENSITIES = new Set<string>(['compact', 'comfortable', 'spacious']);
const VALID_SURFACES = new Set<string>(['bordered', 'elevated', 'minimal']);

export function getShadcnThemePack(id: string | undefined): ShadcnThemePack {
  return SHADCN_THEME_PACKS.find((p) => p.id === id) ?? SUPABASE_THEME_PACK;
}

/**
 * Coerce arbitrary / legacy stored theme & layout settings cleanly onto the
 * zero-AntD shadcn-patterns schema (RF1: stale 'classic'/'mixed'/'kit' values
 * fall back silently to 'supabase' / 'supabase-studio').
 */
export function coerceShadcnThemeSettings(
  raw: unknown,
  defaults: ShadcnThemeSettings = DEFAULT_SHADCN_THEME_SETTINGS,
): ShadcnThemeSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...defaults };
  }
  const obj = raw as Record<string, unknown>;
  const uiStyle: ShadcnUiStyleId = typeof obj.uiStyle === 'string' && VALID_PACK_IDS.has(obj.uiStyle)
    ? (obj.uiStyle as ShadcnUiStyleId)
    : defaults.uiStyle;
  const pack = getShadcnThemePack(uiStyle);

  const rawLayout = typeof obj.navLayout === 'string' ? obj.navLayout : typeof obj.shellMode === 'string' ? obj.shellMode : undefined;
  const navLayout: ShadcnNavLayoutMode = rawLayout && VALID_LAYOUTS.has(rawLayout)
    ? (rawLayout as ShadcnNavLayoutMode)
    : defaults.navLayout;

  const themeMode: ThemeMode = typeof obj.themeMode === 'string' && VALID_MODES.has(obj.themeMode)
    ? (obj.themeMode as ThemeMode)
    : defaults.themeMode;

  const radiusPreset: UiRadiusPreset = typeof obj.radiusPreset === 'string' && VALID_RADII.has(obj.radiusPreset)
    ? (obj.radiusPreset as UiRadiusPreset)
    : pack.defaults.radiusPreset;

  const density: UiDensity = typeof obj.density === 'string' && VALID_DENSITIES.has(obj.density)
    ? (obj.density as UiDensity)
    : pack.defaults.density;

  const surfaceStyle: UiSurfaceStyle = typeof obj.surfaceStyle === 'string' && VALID_SURFACES.has(obj.surfaceStyle)
    ? (obj.surfaceStyle as UiSurfaceStyle)
    : pack.defaults.surfaceStyle;

  const colorPrimary = typeof obj.colorPrimary === 'string' && /^#[0-9a-f]{6}$/i.test(obj.colorPrimary)
    ? obj.colorPrimary
    : pack.defaults.colorPrimary;

  const normalizedWidth = typeof obj.contentWidth === 'string' ? obj.contentWidth.toLowerCase() : '';
  const contentWidth = normalizedWidth === 'fluid' || normalizedWidth === 'fixed' ? normalizedWidth : defaults.contentWidth;

  return {
    uiStyle,
    themeMode,
    colorPrimary,
    radiusPreset,
    density,
    surfaceStyle,
    navLayout,
    contentWidth,
  };
}
