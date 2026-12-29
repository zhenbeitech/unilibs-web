/**
 * Console 运行时偏好设置 schema（@zhenbei/unilibs-runtime-kit · preferences）
 *
 * 类型权威源：console 运行时 theme-provider/storage/use-design-tokens 均消费
 * 此处；@zhenbei/unilibs-web-utils/src/preferences/schema.ts 是给不依赖 runtime 的宿主用的轻量
 * 镜像。修改类型形状先改这里、再同步 utils 镜像，禁止只改一边导致结构漂移。
 *
 * 产品默认主色经 createDefaultSettings(primaryColor) 注入——kit 不内置品牌色。
 *
 * navLayout（2026-09-24 加法式，设计 F1）：NavLayoutMode 枚举正本在
 * @zhenbei/unilibs-web-utils/navigation，本包与 utils 镜像共同消费；存量 layout 字段标弃用
 * 保留（各宿主 settings-drawer 硬编码消费，替换会当场打破宿主），
 * 旧值经 createThemeSettingsStorage 读路径迁移吸收（见 storage.ts）。
 */

import type { LayoutScrollMode } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';

/** 枚举正本在 @zhenbei/unilibs-web-utils/layout；经本包转发给宿主（宿主不必直依赖 utils 取该类型） */
export type { LayoutScrollMode };

export type ThemeMode = 'light' | 'dark' | 'system';
export type NavTheme = 'light' | 'dark';
export type LayoutMode = 'side' | 'top' | 'mix';
export type ContentWidth = 'Fluid' | 'Fixed';

/**
 * 视觉风格轴（2026-10-12 theme-abstraction 设计；2026-12-28 升级开放 ThemePack）。
 * 与明暗轴（themeMode）正交：环境轴管明暗映射，风格轴管整套视觉语言包。
 */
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

/** 视觉风格预设（legacy 形态，存量宿主零破坏；cssScope/seeds 是声明性数据，classic 均无） */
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
   * 旧 ProLayout 风格布局偏好。@deprecated 唯一权威是 `navLayout`；存量 UI 允许
   * 继续读，写侧不再产生新值，残留旧值无害（读路径优先 navLayout）。
   */
  layout: LayoutMode;
  /** 导航布局模式（classic/mixed/top/rail/workspace） */
  navLayout: NavLayoutMode;
  contentWidth: ContentWidth;
  /** 内容区滚动模式（page=整页滚动 / viewport=视口固定局部滚动；枚举正本在 @zhenbei/unilibs-web-utils/layout） */
  scrollMode: LayoutScrollMode;
  fixedHeader: boolean;
  fixSidebar: boolean;
  colorWeak: boolean;
  grayMode: boolean;
  compactAlgorithm: boolean;
  /**
   * 视觉风格轴（2026-10-12 加法式，与 themeMode 正交，见 UiStyleId）。**可选字段**：
   * 存量宿主对象字面量与旧存储零破坏；读路径缺省 `'classic'`——源码直链下三宿主
   * 同时受影响，取最保守加法。
   */
  uiStyle?: UiStyleId;
  /** 界面密度档位（compact/comfortable/spacious，与 compactAlgorithm 双向兼容） */
  density?: UiDensity;
  /** 圆角刻度（sharp/medium/round） */
  radiusPreset?: UiRadiusPreset;
  /** 表面材质（bordered/elevated/minimal） */
  surfaceStyle?: UiSurfaceStyle;
  /**
   * 存储版本标记（v2 = side→mixed 纠偏；v3 = ThemePack + 三轴微调）。
   */
  settingsVersion?: number;
}

export interface ThemePreferenceSettings {
  themeMode: ThemeMode;
  colorPrimary: string;
  compactAlgorithm: boolean;
  /** 视觉风格轴（与 ThemeSettings.uiStyle 同步加法；可选，读路径缺省 classic） */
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

/**
 * 主题设置存储版本（2026-09-25 引入）。当前代 v2：
 * v1 = 窗口期（602c7b5，2026-09-25 07:49–07:57）隐式无字段时代——旧映射
 *      side→classic 曾把旧用户推导进 classic，且挂载 300ms 整体落盘把推导值
 *      固化为 {layout:'side', navLayout:'classic'} 无标记写回，side→mixed 新迁移
 *      被「显式 navLayout 恒优先」短路（卡死根因）；
 * v2 = 现行映射 side→mixed + 读路径一次性纠偏 + 写路径统一盖章本常量。
 */
export const THEME_SETTINGS_STORAGE_VERSION = 4;

/**
 * 按产品主色构建默认设置（键名布局/开关基线两仓一致，唯主色是产品决策）。
 * navLayout 默认 'classic'——kit 保持中性，产品默认（如 'mixed'）由宿主以
 * { ...createDefaultSettings(color), navLayout: 'mixed' } 覆写，签名零改动。
 * scrollMode 默认 'viewport'（视口固定局部滚动）——存量宿主行为零变化；
 * 整页滚动的宿主同样以覆写表达。
 */
export function createDefaultSettings(primaryColor: string): ThemeSettings {
  return {
    themeMode: 'system',
    navTheme: 'light',
    colorPrimary: primaryColor,
    layout: 'side',
    navLayout: 'classic',
    contentWidth: 'Fluid',
    scrollMode: 'viewport',
    fixedHeader: false,
    fixSidebar: true,
    colorWeak: false,
    grayMode: false,
    compactAlgorithm: true,
    uiStyle: 'classic',
    settingsVersion: THEME_SETTINGS_STORAGE_VERSION,
  };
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
 * 视觉风格预设注册表（kit 缺省注册表；宿主覆写走 createThemeProvider 工厂选项
 * uiStylePresets——唯一注入面）。classic 无 seeds/cssScope：应用只写 uiStyle，
 * 不动颜色；airy 自带种子（沿用家族已交付语义「明快=关紧凑」），CSS 形制
 * 映射随 @zhenbei/unilibs-ui-kit-antd/themes/airy.css 发行，色板值以宿主绑定层为准。
 */
export const UI_STYLE_PRESETS: ReadonlyArray<UiStylePreset> = [
  { id: 'classic', name: '经典' },
  { id: 'airy', name: '明快', cssScope: 'airy', seeds: { colorPrimary: '#ff3b5c', compactAlgorithm: false } },
];
