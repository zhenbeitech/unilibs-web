/**
 * 通用轻量偏好设置工具（@zhenbei/unilibs-web-utils · preferences 域）
 *
 * @description 主题/偏好类型的纯函数读写（无 React、无运行时依赖）。
 *
 * ⚠ 类型权威源在 @zhenbei/unilibs-runtime-kit/src/preferences/schema.ts（家族运行时
 * theme-provider/storage 均消费彼处）；本模块是给不依赖 runtime-kit 的宿主
 * （@zhenbei/unilibs-ui-kit-antd 等轻量场景）用的镜像。修改类型形状先改 kit 权威源、
 * 再同步本镜像，禁止只改一边导致结构漂移。
 */

import type { LayoutScrollMode } from '../layout.js';
import type { NavLayoutMode } from '../navigation.js';

export type ThemeMode = 'light' | 'dark' | 'system';
export type NavTheme = 'light' | 'dark';
export type LayoutMode = 'side' | 'top' | 'mix';
export type ContentWidth = 'Fluid' | 'Fixed';

export type BuiltinThemePackId = 'linear' | 'airy' | 'studio' | 'classic';
export type UiStyleId = BuiltinThemePackId | (string & {});

export type UiDensity = 'compact' | 'comfortable' | 'spacious';
export type UiRadiusPreset = 'sharp' | 'medium' | 'round';
export type UiSurfaceStyle = 'bordered' | 'elevated' | 'minimal';

export interface ThemePackSurfacePalette {
  bgLayout: string;
  bgContainer: string;
  bgElevated: string;
  border: string;
  borderSecondary: string;
  split: string;
  textHeading: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  tableHeaderBg: string;
  tableHeaderColor: string;
  tableRowHoverBg: string;
  sidebarBg?: string;
}

export interface ThemePack {
  schemaVersion: 1;
  id: UiStyleId;
  name: string;
  description: string;
  defaults: {
    colorPrimary: string;
    density: UiDensity;
    radiusPreset: UiRadiusPreset;
    surfaceStyle: UiSurfaceStyle;
    colorSuccess?: string;
    colorWarning?: string;
    colorError?: string;
  };
  light?: ThemePackSurfacePalette;
  dark?: ThemePackSurfacePalette;
  chartPalette?: {
    light: ReadonlyArray<string>;
    dark: ReadonlyArray<string>;
  };
  cssScope?: string;
  preview: {
    light: { canvas: string; surface: string; sidebar: string; accent: string };
    dark: { canvas: string; surface: string; sidebar: string; accent: string };
  };
}

export interface PortableThemeProfile {
  schemaVersion: 1;
  uiStyle?: UiStyleId;
  themeMode?: ThemeMode;
  colorPrimary?: string;
  density?: UiDensity;
  radiusPreset?: UiRadiusPreset;
  surfaceStyle?: UiSurfaceStyle;
  navTheme?: NavTheme;
  navLayout?: NavLayoutMode;
}

/** 视觉风格预设（与 kit 权威源 UiStylePreset 同形；cssScope/seeds 是声明性数据，classic 均无） */
export interface UiStylePreset {
  id: UiStyleId;
  /** UI 展示名 */
  name: string;
  /** CSS 作用域标记（classic 无 = 不挂 dataset；airy = `data-ui-style="airy"` 与 `.theme-scope-airy` 双作用域） */
  cssScope?: string;
  /** 主题自带种子：应用时显式取键写入对应 ThemeSettings 字段（不整包 spread）；compactAlgorithm 缺省 = 不动 */
  seeds?: { colorPrimary: string; compactAlgorithm?: boolean };
}

export interface ThemeSettings {
  themeMode: ThemeMode;
  navTheme: NavTheme;
  colorPrimary: string;
  /**
   * 旧 ProLayout 风格布局偏好。@deprecated 唯一权威是 `navLayout`（2026-09-24 加法式迁移，
   * 设计 F1）；存量 UI 允许继续读，写侧不再产生新值，读路径见 legacyLayoutToNavLayout。
   */
  layout: LayoutMode;
  /** 导航布局模式（classic/mixed/top/rail/workspace；枚举正本在 ./navigation） */
  navLayout: NavLayoutMode;
  contentWidth: ContentWidth;
  /** 内容区滚动模式（page=整页滚动 / viewport=视口固定局部滚动；枚举正本在 ./layout） */
  scrollMode: LayoutScrollMode;
  fixedHeader: boolean;
  fixSidebar: boolean;
  colorWeak: boolean;
  grayMode: boolean;
  compactAlgorithm: boolean;
  /**
   * 视觉风格轴（2026-10-12 加法式，与 kit 权威源同步）。**可选字段**：存量宿主
   * 对象字面量与旧存储零破坏；读路径缺省 `'classic'`。
   */
  uiStyle?: UiStyleId;
  /** 界面密度档位（compact/comfortable/spacious，与 kit 权威源同步） */
  density?: UiDensity;
  /** 圆角刻度（sharp/medium/round） */
  radiusPreset?: UiRadiusPreset;
  /** 表面材质（bordered/elevated/minimal） */
  surfaceStyle?: UiSurfaceStyle;
  /**
   * 存储版本标记（与 kit 权威源同步）。
   */
  settingsVersion?: number;
}

export interface ThemePreferenceSettings {
  themeMode: ThemeMode;
  colorPrimary: string;
  compactAlgorithm: boolean;
  /** 视觉风格轴（与 kit 权威源同步加法；可选，读路径缺省 classic） */
  uiStyle?: UiStyleId;
  density?: UiDensity;
  radiusPreset?: UiRadiusPreset;
  surfaceStyle?: UiSurfaceStyle;
}

export interface LayoutPreferenceSettings {
  navTheme: NavTheme;
  /** @deprecated 见 ThemeSettings.layout */
  layout: LayoutMode;
  /** 导航布局模式（与 ThemeSettings.navLayout 同步加法） */
  navLayout: NavLayoutMode;
  contentWidth: ContentWidth;
  /** 内容区滚动模式（与 ThemeSettings.scrollMode 同步加法） */
  scrollMode: LayoutScrollMode;
  fixedHeader: boolean;
  fixSidebar: boolean;
}

export interface DisplayPreferenceSettings {
  grayMode: boolean;
  colorWeak: boolean;
}

export interface ThemeStorageReadOptions {
  storage?: Storage;
  storageKey?: string;
  defaults?: ThemeSettings;
  initialSettings?: Partial<ThemeSettings>;
}

export interface ThemeStorageWriteOptions {
  storage?: Storage;
  storageKey?: string;
}

export const DEFAULT_THEME_SETTINGS_STORAGE_KEY = 'theme-settings';

/** 主题设置存储版本（与 kit 权威源 THEME_SETTINGS_STORAGE_VERSION 同步）。 */
export const THEME_SETTINGS_STORAGE_VERSION = 4;

export const defaultSettings: ThemeSettings = {
  themeMode: 'system',
  navTheme: 'light',
  colorPrimary: '#1677ff',
  layout: 'side',
  navLayout: 'classic',
  contentWidth: 'Fluid',
  scrollMode: 'viewport',
  fixedHeader: false,
  fixSidebar: true,
  colorWeak: false,
  grayMode: false,
  compactAlgorithm: false,
  uiStyle: 'classic',
  settingsVersion: THEME_SETTINGS_STORAGE_VERSION,
};

/**
 * 旧 `layout` 偏好 → 导航布局模式的读路径迁移映射（2026-09-24 设计 §6.2；
 * 2026-09-25 nav-ia-domain-axis 二次修订：side 与未知值改迁 mixed——
 * 分层导航是产品默认体验，旧用户不再落无模块层的 classic）：
 * side→mixed / mix→mixed / top→top；未知值回落 mixed（永不白屏）。
 * kit createThemeSettingsStorage 的读路径与本镜像 readStoredThemeSettings 共用此映射。
 */
export function legacyLayoutToNavLayout(layout: LayoutMode | string | null | undefined): NavLayoutMode {
  if (layout === 'top') {
    return 'top';
  }

  return 'mixed';
}

/**
 * 窗口期（602c7b5，2026-09-25 07:49–07:57）旧映射原样保留：side→classic /
 * mix→mixed / top→top；未知值回落 classic。仅供热纠偏 gate 判定「存量 navLayout
 * 是否恰为 V1 机器写回」，禁止新代码消费。
 *
 * @deprecated 权威映射是 {@link legacyLayoutToNavLayout}（side/未知→mixed）；
 * 本函数是一次性纠偏的判定基线，随纠偏窗口期人群消亡后可移除。
 */
export function legacyLayoutToNavLayoutV1(layout: LayoutMode | string | null | undefined): NavLayoutMode {
  if (layout === 'mix') {
    return 'mixed';
  }

  if (layout === 'top') {
    return 'top';
  }

  return 'classic';
}

export const THEME_COLOR_PRESETS = [
  { key: '拂晓蓝（默认）', color: '#1677ff' },
  { key: '薄暮', color: '#f5222d' },
  { key: '火山', color: '#fa541c' },
  { key: '日暮', color: '#faad14' },
  { key: '明青', color: '#13c2c2' },
  { key: '极光绿', color: '#52c41a' },
  { key: '极客蓝', color: '#2f54eb' },
  { key: '酱紫', color: '#722ed1' },
] as const;

export const MODERN_COLOR_PRESETS = [
  { key: '电光紫', color: '#6c47ff' },
  { key: '极简黑', color: '#18181b' },
  { key: '靛蓝', color: '#635bff' },
  { key: '钴蓝', color: '#2563eb' },
  { key: '天青', color: '#0284c7' },
  { key: '雅青', color: '#0d9488' },
  { key: '翠绿', color: '#059669' },
  { key: '琥珀', color: '#d97706' },
  { key: '玫红', color: '#e11d48' },
  { key: '紫罗兰', color: '#7c3aed' },
] as const;

/**
 * 视觉风格预设注册表（与 kit 权威源 UI_STYLE_PRESETS 同值镜像；漂移由
 * runtime-kit schema.test 镜像等价断言兜住）。airy 自带种子沿用家族已
 * 交付语义「明快=关紧凑」，CSS 形制映射随 @zhenbei/unilibs-ui-kit-antd/themes/airy.css 发行。
 */
export const UI_STYLE_PRESETS: ReadonlyArray<UiStylePreset> = [
  { id: 'classic', name: '经典' },
  { id: 'airy', name: '明快', cssScope: 'airy', seeds: { colorPrimary: '#ff3b5c', compactAlgorithm: false } },
];
