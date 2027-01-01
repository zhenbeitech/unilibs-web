/**
 * AntD 6 主题配置编译器（@zhenbei/unilibs-console-kit · preferences）
 *
 * 将声明式 ThemePack + 用户覆盖轴（colorPrimary / density / radiusPreset /
 * surfaceStyle / isDarkMode）正向编译为 Ant Design 6 ConfigProvider.theme，
 * 让 AntD 算法自动派生完整的悬停/激活/边框/浅底色阶，避免 CSS 硬覆盖与
 * theme.useToken() 脱节。
 */

import { theme as antdTheme } from 'antd';
import type { MappingAlgorithm, ThemeConfig } from 'antd';
import type { ThemePack, UiDensity, UiRadiusPreset, UiSurfaceStyle } from './schema';

const UNILIBS_FONT_FAMILY = [
  'Inter',
  '-apple-system',
  'BlinkMacSystemFont',
  "'Segoe UI'",
  "'PingFang SC'",
  "'Hiragino Sans GB'",
  "'Microsoft YaHei'",
  'sans-serif',
].join(', ');

export interface ThemeConfigInput {
  colorPrimary: string;
  compact: boolean;
  isDarkMode: boolean;
  themePack?: ThemePack;
  density?: UiDensity;
  radiusPreset?: UiRadiusPreset;
  surfaceStyle?: UiSurfaceStyle;
}

const RADIUS_SCALE: Record<UiRadiusPreset, { base: number; xs: number; sm: number; lg: number; outer: number }> = {
  sharp: { base: 4, xs: 1, sm: 2, lg: 6, outer: 4 },
  medium: { base: 8, xs: 4, sm: 6, lg: 12, outer: 8 },
  round: { base: 12, xs: 4, sm: 8, lg: 16, outer: 12 },
};

const SUPABASE_RADIUS_SCALE: Record<UiRadiusPreset, { base: number; xs: number; sm: number; lg: number; outer: number }> = {
  sharp: { base: 4, xs: 2, sm: 2, lg: 6, outer: 4 },
  medium: { base: 6, xs: 2, sm: 4, lg: 8, outer: 6 },
  round: { base: 10, xs: 4, sm: 6, lg: 12, outer: 10 },
};

const SUPABASE_DENSITY_SCALE: Record<
  UiDensity,
  {
    controlHeightXS: number;
    controlHeightSM: number;
    controlHeight: number;
    controlHeightLG: number;
    menuItemHeight: number;
    tablePadY: number;
    tablePadX: number;
    tablePadYMD: number;
    tablePadYSM: number;
    cardBodyPad: number;
    cardBodyPadSM: number;
    cardHeaderHeight: number;
    formItemMarginBottom: number;
  }
> = {
  compact: {
    controlHeightXS: 18,
    controlHeightSM: 24,
    controlHeight: 28,
    controlHeightLG: 34,
    menuItemHeight: 30,
    tablePadY: 8,
    tablePadX: 12,
    tablePadYMD: 6,
    tablePadYSM: 5,
    cardBodyPad: 16,
    cardBodyPadSM: 12,
    cardHeaderHeight: 40,
    formItemMarginBottom: 14,
  },
  comfortable: {
    controlHeightXS: 20,
    controlHeightSM: 26,
    controlHeight: 32,
    controlHeightLG: 38,
    menuItemHeight: 32,
    tablePadY: 11,
    tablePadX: 16,
    tablePadYMD: 9,
    tablePadYSM: 7,
    cardBodyPad: 20,
    cardBodyPadSM: 16,
    cardHeaderHeight: 44,
    formItemMarginBottom: 16,
  },
  spacious: {
    controlHeightXS: 22,
    controlHeightSM: 28,
    controlHeight: 36,
    controlHeightLG: 42,
    menuItemHeight: 36,
    tablePadY: 14,
    tablePadX: 16,
    tablePadYMD: 11,
    tablePadYSM: 8,
    cardBodyPad: 24,
    cardBodyPadSM: 18,
    cardHeaderHeight: 48,
    formItemMarginBottom: 20,
  },
};

const DENSITY_SCALE: Record<
  UiDensity,
  {
    controlHeightXS: number;
    controlHeightSM: number;
    controlHeight: number;
    controlHeightLG: number;
    menuItemHeight: number;
    tablePadY: number;
    tablePadX: number;
    tablePadYMD: number;
    tablePadYSM: number;
    cardBodyPad: number;
    cardBodyPadSM: number;
    cardHeaderHeight: number;
    formItemMarginBottom: number;
  }
> = {
  compact: {
    controlHeightXS: 18,
    controlHeightSM: 24,
    controlHeight: 30,
    controlHeightLG: 36,
    menuItemHeight: 34,
    tablePadY: 8,
    tablePadX: 12,
    tablePadYMD: 6,
    tablePadYSM: 5,
    cardBodyPad: 16,
    cardBodyPadSM: 12,
    cardHeaderHeight: 42,
    formItemMarginBottom: 14,
  },
  comfortable: {
    controlHeightXS: 20,
    controlHeightSM: 26,
    controlHeight: 34,
    controlHeightLG: 40,
    menuItemHeight: 34,
    tablePadY: 12,
    tablePadX: 16,
    tablePadYMD: 10,
    tablePadYSM: 7,
    cardBodyPad: 20,
    cardBodyPadSM: 16,
    cardHeaderHeight: 48,
    formItemMarginBottom: 18,
  },
  spacious: {
    controlHeightXS: 22,
    controlHeightSM: 28,
    controlHeight: 38,
    controlHeightLG: 44,
    menuItemHeight: 42,
    tablePadY: 14,
    tablePadX: 16,
    tablePadYMD: 12,
    tablePadYSM: 8,
    cardBodyPad: 24,
    cardBodyPadSM: 18,
    cardHeaderHeight: 52,
    formItemMarginBottom: 20,
  },
};

function resolveDensity(input: Pick<ThemeConfigInput, 'density' | 'compact' | 'themePack'>): UiDensity {
  if (input.density) {
    return input.density;
  }
  if (input.themePack?.defaults.density) {
    return input.compact ? 'compact' : input.themePack.defaults.density;
  }
  return input.compact ? 'compact' : 'comfortable';
}

function resolveRadiusPreset(input: Pick<ThemeConfigInput, 'radiusPreset' | 'themePack'>): UiRadiusPreset {
  return input.radiusPreset ?? input.themePack?.defaults.radiusPreset ?? 'medium';
}

function resolveRadiusScale(themePack?: ThemePack) {
  return themePack?.id === 'supabase' ? SUPABASE_RADIUS_SCALE : RADIUS_SCALE;
}

function resolveDensityScale(themePack?: ThemePack) {
  return themePack?.id === 'supabase' ? SUPABASE_DENSITY_SCALE : DENSITY_SCALE;
}

export function createUnilibsAlgorithms(
  input: Pick<ThemeConfigInput, 'isDarkMode' | 'compact' | 'density' | 'radiusPreset' | 'themePack'>,
): Array<MappingAlgorithm> {
  const density = resolveDensity(input);
  const radiusPreset = resolveRadiusPreset(input);
  const radius = resolveRadiusScale(input.themePack)[radiusPreset];
  const scale = resolveDensityScale(input.themePack)[density];
  const isCompact = input.density !== undefined ? input.density === 'compact' : density === 'compact' || Boolean(input.compact);

  const geometryAlgorithm: MappingAlgorithm = (seedToken, inheritedMapToken) => {
    const token = inheritedMapToken ?? antdTheme.defaultAlgorithm(seedToken);

    return {
      ...token,
      fontSizeSM: 12,
      fontSize: 14,
      fontSizeLG: 16,
      fontSizeXL: 20,
      fontSizeHeading1: 30,
      fontSizeHeading2: 24,
      fontSizeHeading3: 20,
      fontSizeHeading4: 16,
      fontSizeHeading5: 14,
      lineHeightSM: 20 / 12,
      lineHeight: 22 / 14,
      lineHeightLG: 24 / 16,
      lineHeightHeading1: 1.35,
      lineHeightHeading2: 1.35,
      lineHeightHeading3: 1.3,
      lineHeightHeading4: 1.45,
      lineHeightHeading5: 22 / 14,
      controlHeightXS: scale.controlHeightXS,
      controlHeightSM: scale.controlHeightSM,
      controlHeight: scale.controlHeight,
      controlHeightLG: scale.controlHeightLG,
      borderRadius: radius.base,
      borderRadiusXS: radius.xs,
      borderRadiusSM: radius.sm,
      borderRadiusLG: radius.lg,
      borderRadiusOuter: radius.outer,
    };
  };

  return [
    input.isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    ...(isCompact ? [antdTheme.compactAlgorithm] : []),
    geometryAlgorithm,
  ];
}

function isNearBlackHex(hex: string): boolean {
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return r * 0.299 + g * 0.587 + b * 0.114 < 48;
}

export function createUnilibsThemeConfig(input: ThemeConfigInput): ThemeConfig {
  const { isDarkMode, themePack } = input;
  const isSupabase = themePack?.id === 'supabase';
  const density = resolveDensity(input);
  const radiusPreset = resolveRadiusPreset(input);
  const radius = resolveRadiusScale(themePack)[radiusPreset];
  const scale = resolveDensityScale(themePack)[density];
  const surface = isDarkMode ? themePack?.dark : themePack?.light;
  const defaults = themePack?.defaults;

  // 极简黑白主题（如 #18181b）在暗色模式下自动反转为亮白主色 + 深黑前景字（Linear / Vercel 规范）
  const invertedMonoDark = isDarkMode && isNearBlackHex(input.colorPrimary);
  const effectivePrimary = invertedMonoDark ? '#fafafa' : input.colorPrimary;

  const token: NonNullable<ThemeConfig['token']> = {
    colorPrimary: effectivePrimary,
    colorInfo: effectivePrimary,
    ...(invertedMonoDark ? { colorTextLightSolid: '#09090b' } : {}),
    colorSuccess: defaults?.colorSuccess ?? '#10b981',
    colorWarning: defaults?.colorWarning ?? '#f59e0b',
    colorError: defaults?.colorError ?? '#ef4444',
    fontFamily: UNILIBS_FONT_FAMILY,
    borderRadius: radius.base,
    borderRadiusXS: radius.xs,
    borderRadiusSM: radius.sm,
    borderRadiusLG: radius.lg,
    borderRadiusOuter: radius.outer,
    controlHeight: scale.controlHeight,
    controlHeightSM: scale.controlHeightSM,
    controlHeightLG: scale.controlHeightLG,
    ...(surface
      ? {
          colorBgLayout: surface.bgLayout,
          colorBgContainer: surface.bgContainer,
          colorBgElevated: surface.bgElevated,
          colorBorder: surface.border,
          colorBorderSecondary: surface.borderSecondary,
          colorSplit: surface.split,
          colorTextHeading: surface.textHeading,
          colorText: surface.text,
          colorTextSecondary: surface.textSecondary,
          colorTextTertiary: surface.textTertiary,
        }
      : {}),
  };

  const components: NonNullable<ThemeConfig['components']> = {
    Layout: {
      headerHeight: isSupabase ? 48 : 56,
      ...(surface
        ? {
            bodyBg: surface.bgLayout,
            headerBg: isSupabase ? (surface.sidebarBg ?? surface.bgContainer) : surface.bgContainer,
            siderBg: surface.sidebarBg ?? surface.bgContainer,
            triggerBg: surface.sidebarBg ?? surface.bgContainer,
          }
        : {}),
    },
    Menu: {
      itemHeight: scale.menuItemHeight,
      itemMarginBlock: 2,
      itemMarginInline: 8,
      itemBorderRadius: radius.base,
      subMenuItemBorderRadius: radius.base,
      activeBarBorderWidth: 0,
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
    },
    Form: {
      itemMarginBottom: scale.formItemMarginBottom,
    },
    Table: {
      cellPaddingBlock: scale.tablePadY,
      cellPaddingInline: scale.tablePadX,
      cellPaddingBlockMD: scale.tablePadYMD,
      cellPaddingInlineMD: scale.tablePadX,
      cellPaddingBlockSM: scale.tablePadYSM,
      cellPaddingInlineSM: Math.max(8, scale.tablePadX - 4),
      ...(surface
        ? {
            headerBg: surface.tableHeaderBg,
            headerColor: surface.tableHeaderColor,
            rowHoverBg: surface.tableRowHoverBg,
            borderColor: surface.borderSecondary,
          }
        : {}),
    },
    Button: {
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      paddingInlineSM: 8,
      ...(invertedMonoDark ? { primaryColor: '#09090b' } : {}),
      ...(isSupabase
        ? {
            fontWeight: 500,
            contentFontSize: 13,
            contentFontSizeSM: 12,
            primaryColor: isDarkMode ? '#fafafa' : '#171717',
          }
        : {}),
    },
    ...(isSupabase
      ? {
          Input: {
            colorBorder: isDarkMode ? '#393939' : '#c7c7c7',
            hoverBorderColor: isDarkMode ? '#454545' : '#8f8f8f',
            activeBorderColor: isDarkMode ? '#454545' : '#8f8f8f',
            activeShadow: '0 0 0 2px rgba(62, 207, 142, 0.16)',
          },
          Select: {
            colorBorder: isDarkMode ? '#393939' : '#c7c7c7',
            hoverBorderColor: isDarkMode ? '#454545' : '#8f8f8f',
            activeBorderColor: isDarkMode ? '#454545' : '#8f8f8f',
            activeOutlineColor: 'rgba(62, 207, 142, 0.16)',
          },
        }
      : {}),
    Pagination: {
      itemSize: density === 'compact' ? 28 : 32,
      itemSizeSM: 24,
      itemSizeLG: 36,
    },
    Tabs: {
      titleFontSize: 14,
      titleFontSizeLG: 16,
      titleFontSizeSM: 12,
      horizontalItemPadding: '10px 0',
      horizontalMargin: '0 0 16px 0',
      ...(isSupabase
        ? {
            inkBarColor: isDarkMode ? '#fafafa' : '#171717',
            itemSelectedColor: isDarkMode ? '#fafafa' : '#171717',
            itemColor: isDarkMode ? '#898989' : '#707070',
            itemHoverColor: isDarkMode ? '#fafafa' : '#171717',
          }
        : {}),
    },
    Card: {
      headerHeight: scale.cardHeaderHeight,
      headerHeightSM: Math.max(38, scale.cardHeaderHeight - 6),
      headerFontSize: 15,
      headerFontSizeSM: 14,
      bodyPadding: scale.cardBodyPad,
      bodyPaddingSM: scale.cardBodyPadSM,
      headerPadding: scale.cardBodyPad,
      headerPaddingSM: scale.cardBodyPadSM,
    },
    Modal: {
      titleFontSize: 16,
    },
    Drawer: {
      footerPaddingBlock: 12,
      footerPaddingInline: 24,
    },
    Tag: {
      borderRadiusSM: isSupabase ? 9999 : Math.min(radius.sm, 6),
    },
  };

  return {
    token,
    algorithm: createUnilibsAlgorithms({ isDarkMode, compact: density === 'compact', density, radiusPreset, themePack }),
    components,
    cssVar: {
      key: 'app',
      prefix: 'ant',
    },
  };
}
