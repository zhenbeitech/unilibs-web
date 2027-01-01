/**
 * 内置声明式主题包注册表（@zhenbei/unilibs-console-kit · preferences）
 *
 * 4 套标志性主题包（clerk / linear / stripe / classic），全部为纯数据声明，
 * 经 createUnilibsThemeConfig 正向编译为 AntD 6 ConfigProvider.theme，
 * 并配合 @zhenbei/unilibs-console-kit/themes/theme-packs.css 呈现架构级壳层差异
 * （Inset 悬浮主画布 / 极简高反差黑白 / 精致微光多层阴影 / 经典双卡兼容）。
 */

import type { ThemePack, UiStyleId } from './schema';

/** Supabase Studio：零饱和纯中性灰阶 + 标志翠绿 + 锐利 1px 细边框（亮/暗双模式 1:1 还原） */
export const SUPABASE_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'supabase',
  name: 'Supabase Studio',
  description: '零饱和纯中性灰阶、标志翠绿描边按钮与等宽工程级排版',
  cssScope: 'supabase',
  defaults: {
    colorPrimary: '#3ecf8e',
    density: 'comfortable',
    radiusPreset: 'medium',
    surfaceStyle: 'bordered',
    colorSuccess: '#3ecf8e',
    colorWarning: '#db8e00',
    colorError: '#e54d2e',
  },
  light: {
    bgLayout: '#f8f8f8',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#dfdfdf',
    borderSecondary: '#ededed',
    split: '#dfdfdf',
    textHeading: '#171717',
    text: '#171717',
    textSecondary: '#525252',
    textTertiary: '#707070',
    tableHeaderBg: '#f3f3f3',
    tableHeaderColor: '#707070',
    tableRowHoverBg: '#f3f3f3',
    sidebarBg: '#fcfcfc',
  },
  dark: {
    bgLayout: '#121212',
    bgContainer: '#1f1f1f',
    bgElevated: '#242424',
    border: '#2e2e2e',
    borderSecondary: '#242424',
    split: '#2e2e2e',
    textHeading: '#fafafa',
    text: '#fafafa',
    textSecondary: '#b4b4b4',
    textTertiary: '#898989',
    tableHeaderBg: '#1f1f1f',
    tableHeaderColor: '#898989',
    tableRowHoverBg: '#242424',
    sidebarBg: '#171717',
  },
  chartPalette: {
    light: ['#3ecf8e', '#097c4f', '#2563eb', '#dc7618', '#e54d2e'],
    dark: ['#3ecf8e', '#2ea67a', '#60a5fa', '#db8e00', '#f16a50'],
  },
  preview: {
    light: { canvas: '#f8f8f8', surface: '#ffffff', sidebar: '#fcfcfc', accent: '#3ecf8e' },
    dark: { canvas: '#121212', surface: '#1f1f1f', sidebar: '#171717', accent: '#3ecf8e' },
  },
};

/** Modern Unilibs Design：柔和微灰外框 + 圆角纯净主画布（Inset 层次）+ 电光紫主色 */
export const CLERK_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'clerk',
  name: 'Modern Unilibs Design',
  description: '浅灰外框、紫色主操作，突出成员身份和表格内容',
  cssScope: 'clerk',
  defaults: {
    colorPrimary: '#6c47ff',
    density: 'comfortable',
    radiusPreset: 'medium',
    surfaceStyle: 'bordered',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
  },
  light: {
    bgLayout: '#f5f5f8',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#e4e4e7',
    borderSecondary: '#ececef',
    split: '#e4e4e7',
    textHeading: '#09090b',
    text: '#18181b',
    textSecondary: '#52525b',
    textTertiary: '#a1a1aa',
    tableHeaderBg: '#f4f4f7',
    tableHeaderColor: '#52525b',
    tableRowHoverBg: '#f4f4f7',
    sidebarBg: '#f1f1f6',
  },
  dark: {
    bgLayout: '#09090b',
    bgContainer: '#111114',
    bgElevated: '#18181c',
    border: '#27272a',
    borderSecondary: '#1f1f23',
    split: '#27272a',
    textHeading: '#fafafa',
    text: '#e4e4e7',
    textSecondary: '#a1a1aa',
    textTertiary: '#71717a',
    tableHeaderBg: '#18181c',
    tableHeaderColor: '#a1a1aa',
    tableRowHoverBg: '#18181c',
    sidebarBg: '#0d0d10',
  },
  chartPalette: {
    light: ['#6c47ff', '#10b981', '#0284c7', '#f59e0b', '#ec4899'],
    dark: ['#818cf8', '#34d399', '#38bdf8', '#fbbf24', '#f472b6'],
  },
  preview: {
    light: { canvas: '#f5f5f8', surface: '#ffffff', sidebar: '#f1f1f6', accent: '#6c47ff' },
    dark: { canvas: '#09090b', surface: '#111114', sidebar: '#0d0d10', accent: '#818cf8' },
  },
};

/** 极简黑白（Linear / Vercel 风格）：高反差黑白灰中性色 + 锐利 1px 细线 + 零噪音排版 */
export const LINEAR_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'linear',
  name: '极简黑白',
  description: 'Linear / Vercel 极简高反差黑白主色与锐利 1px 细线',
  cssScope: 'linear',
  defaults: {
    colorPrimary: '#18181b',
    density: 'comfortable',
    radiusPreset: 'sharp',
    surfaceStyle: 'bordered',
    colorSuccess: '#16a34a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
  },
  light: {
    bgLayout: '#ffffff',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#e4e4e7',
    borderSecondary: '#ececef',
    split: '#e4e4e7',
    textHeading: '#09090b',
    text: '#18181b',
    textSecondary: '#52525b',
    textTertiary: '#a1a1aa',
    tableHeaderBg: '#fafafa',
    tableHeaderColor: '#71717a',
    tableRowHoverBg: '#f4f4f5',
    sidebarBg: '#fafafa',
  },
  dark: {
    bgLayout: '#0a0a0a',
    bgContainer: '#111113',
    bgElevated: '#18181b',
    border: '#27272a',
    borderSecondary: '#1e1e21',
    split: '#27272a',
    textHeading: '#fafafa',
    text: '#e4e4e7',
    textSecondary: '#a1a1aa',
    textTertiary: '#71717a',
    tableHeaderBg: '#141416',
    tableHeaderColor: '#a1a1aa',
    tableRowHoverBg: '#1a1a1e',
    sidebarBg: '#09090b',
  },
  chartPalette: {
    light: ['#18181b', '#2563eb', '#16a34a', '#d97706', '#7c3aed'],
    dark: ['#fafafa', '#60a5fa', '#4ade80', '#fbbf24', '#a78bfa'],
  },
  preview: {
    light: { canvas: '#ffffff', surface: '#ffffff', sidebar: '#fafafa', accent: '#18181b' },
    dark: { canvas: '#0a0a0a', surface: '#111113', sidebar: '#09090b', accent: '#fafafa' },
  },
};

/** 精致微光（Stripe / Raycast 风格）：靛紫微光 + 细腻多层轻浮阴影 + 高级蓝灰层次 */
export const STRIPE_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'stripe',
  name: '精致微光',
  description: 'Stripe / Raycast 蓝灰景深、多层轻浮阴影与按钮微高光',
  cssScope: 'stripe',
  defaults: {
    colorPrimary: '#635bff',
    density: 'comfortable',
    radiusPreset: 'round',
    surfaceStyle: 'elevated',
    colorSuccess: '#0ea56c',
    colorWarning: '#e5850b',
    colorError: '#df1b41',
  },
  light: {
    bgLayout: '#f6f8fb',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#e3e8ee',
    borderSecondary: '#edf1f7',
    split: '#e3e8ee',
    textHeading: '#0a2540',
    text: '#1a1f36',
    textSecondary: '#4f566b',
    textTertiary: '#8792a2',
    tableHeaderBg: '#f7fafc',
    tableHeaderColor: '#697386',
    tableRowHoverBg: '#f7fafc',
    sidebarBg: '#f6f8fb',
  },
  dark: {
    bgLayout: '#0b0f1a',
    bgContainer: '#111827',
    bgElevated: '#172033',
    border: '#243047',
    borderSecondary: '#1b2436',
    split: '#243047',
    textHeading: '#f8fafc',
    text: '#e2e8f0',
    textSecondary: '#94a3b8',
    textTertiary: '#64748b',
    tableHeaderBg: '#141c2d',
    tableHeaderColor: '#94a3b8',
    tableRowHoverBg: '#1a2438',
    sidebarBg: '#0b0f1a',
  },
  chartPalette: {
    light: ['#635bff', '#0ea56c', '#00a4e4', '#e5850b', '#df1b41'],
    dark: ['#807bff', '#34d399', '#38bdf8', '#fbbf24', '#fb7185'],
  },
  preview: {
    light: { canvas: '#f6f8fb', surface: '#ffffff', sidebar: '#f6f8fb', accent: '#635bff' },
    dark: { canvas: '#0b0f1a', surface: '#111827', sidebar: '#0b0f1a', accent: '#807bff' },
  },
};

/** 保留导出（供存量偏好或扩展选用） */
export const AIRY_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'airy',
  name: '明快浮层',
  description: '白卡轻浮、大圆角胶囊标签与宽松呼吸感',
  cssScope: 'airy',
  defaults: {
    colorPrimary: '#ff3b5c',
    density: 'spacious',
    radiusPreset: 'round',
    surfaceStyle: 'elevated',
    colorSuccess: '#10b981',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
  },
  light: {
    bgLayout: '#f6f7f9',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#e6e8ed',
    borderSecondary: '#eff1f5',
    split: '#dfe4ec',
    textHeading: '#0b0f14',
    text: '#1f2937',
    textSecondary: '#4b5563',
    textTertiary: '#9ca3af',
    tableHeaderBg: 'transparent',
    tableHeaderColor: '#6b7280',
    tableRowHoverBg: '#f7f8fa',
    sidebarBg: '#ffffff',
  },
  dark: {
    bgLayout: '#0b0d12',
    bgContainer: '#151924',
    bgElevated: '#1b2130',
    border: '#2e3646',
    borderSecondary: '#252b39',
    split: '#333d4f',
    textHeading: '#f5f7fb',
    text: '#e5e7eb',
    textSecondary: '#9ca3af',
    textTertiary: '#6b7280',
    tableHeaderBg: 'transparent',
    tableHeaderColor: '#9aa1ad',
    tableRowHoverBg: '#1a2030',
    sidebarBg: '#121620',
  },
  chartPalette: {
    light: ['#ff3b5c', '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'],
    dark: ['#fb7185', '#34d399', '#60a5fa', '#fbbf24', '#a78bfa'],
  },
  preview: {
    light: { canvas: '#f6f7f9', surface: '#ffffff', sidebar: '#ffffff', accent: '#ff3b5c' },
    dark: { canvas: '#0b0d12', surface: '#151924', sidebar: '#121620', accent: '#fb7185' },
  },
};

export const STUDIO_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'studio',
  name: '温润暖灰',
  description: '柔和纸感暖灰与雅青主色，长时间阅读低疲劳',
  cssScope: 'studio',
  defaults: {
    colorPrimary: '#0d9488',
    density: 'comfortable',
    radiusPreset: 'medium',
    surfaceStyle: 'minimal',
    colorSuccess: '#059669',
    colorWarning: '#d97706',
    colorError: '#dc2626',
  },
  light: {
    bgLayout: '#f6f5f1',
    bgContainer: '#ffffff',
    bgElevated: '#ffffff',
    border: '#e7e5df',
    borderSecondary: '#efede8',
    split: '#e5e2db',
    textHeading: '#1c1917',
    text: '#292524',
    textSecondary: '#57534e',
    textTertiary: '#a8a29e',
    tableHeaderBg: '#faf9f6',
    tableHeaderColor: '#78716c',
    tableRowHoverBg: '#f5f4ef',
    sidebarBg: '#faf9f6',
  },
  dark: {
    bgLayout: '#111110',
    bgContainer: '#191917',
    bgElevated: '#22211e',
    border: '#2c2a26',
    borderSecondary: '#23221f',
    split: '#2c2a26',
    textHeading: '#f5f5f4',
    text: '#e7e5e4',
    textSecondary: '#a8a29e',
    textTertiary: '#78716c',
    tableHeaderBg: '#1c1b18',
    tableHeaderColor: '#a8a29e',
    tableRowHoverBg: '#22211d',
    sidebarBg: '#151513',
  },
  chartPalette: {
    light: ['#0d9488', '#d97706', '#2563eb', '#e11d48', '#7c3aed'],
    dark: ['#2dd4bf', '#fbbf24', '#60a5fa', '#fb7185', '#a78bfa'],
  },
  preview: {
    light: { canvas: '#f6f5f1', surface: '#ffffff', sidebar: '#faf9f6', accent: '#0d9488' },
    dark: { canvas: '#111110', surface: '#191917', sidebar: '#151513', accent: '#2dd4bf' },
  },
};

export const CLASSIC_THEME_PACK: ThemePack = {
  schemaVersion: 1,
  id: 'classic',
  name: '经典兼容',
  description: '传统 Ant Design 紧凑信息密度、经典蓝与双卡片形态',
  defaults: {
    colorPrimary: '#1677ff',
    density: 'compact',
    radiusPreset: 'sharp',
    surfaceStyle: 'bordered',
    colorSuccess: '#3ec093',
    colorWarning: '#f7ad60',
    colorError: '#f24957',
  },
  preview: {
    light: { canvas: '#f5f5f5', surface: '#ffffff', sidebar: '#ffffff', accent: '#1677ff' },
    dark: { canvas: '#000000', surface: '#141414', sidebar: '#1f1f1f', accent: '#1668dc' },
  },
};

export const BUILTIN_THEME_PACKS: ReadonlyArray<ThemePack> = [
  SUPABASE_THEME_PACK,
  CLERK_THEME_PACK,
  LINEAR_THEME_PACK,
  STRIPE_THEME_PACK,
  CLASSIC_THEME_PACK,
];

export function findThemePack(packs: ReadonlyArray<ThemePack>, id?: UiStyleId): ThemePack | undefined {
  if (!id) {
    return undefined;
  }
  return packs.find((pack) => pack.id === id);
}

/** Only user-editable seeds belong in the persisted appearance. */
export function themePackSettings(pack: ThemePack) {
  const { colorPrimary, density, surfaceStyle, radiusPreset } = pack.defaults;
  return { uiStyle: pack.id, colorPrimary, density, surfaceStyle, radiusPreset, compactAlgorithm: density === 'compact' };
}
