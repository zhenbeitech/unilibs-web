/**
 * 主题 Provider 工厂（@unilibs/runtime-kit · preferences）
 *
 * Provider/Hook 机制（context、防抖持久化、系统主题监听、DOM 同步编排）在 kit；
 * 产品差异经工厂注入：主题配置工厂（各宿主各自的 tokens/算法）、默认
 * 设置（含产品主色）、存储件（键名是产品决策）。每宿主调用一次，返回绑定到
 * 同一 Context 实例的 Provider 与 hooks。
 *
 * 机制实现取自家族 ui-kit（2026-09-16 对账统一）：系统主题用
 * useSyncExternalStore（始终在线快照，避免 effect 内 setState 级联渲染），
 * update 函数用空依赖 useCallback（稳定引用，React Compiler 兼容），持久化
 * effect 依赖 themeSettings（修复旧版空依赖导致的「挂载后改主题不落盘」）。
 *
 * 视觉风格轴（2026-10-12 theme-abstraction 设计）：uiStyle 与 themeMode 正交，
 * 读路径缺省 classic（红线 1）；预设注册表经工厂选项 uiStylePresets 注入（唯一
 * 注入面，缺省 kit registry），applyUiStyle 机制化「一个动作两件事」——应用预设
 * 写 uiStyle + 种子、回切经存储 side-key 整组恢复（无快照只写 uiStyle，红线 2）。
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { applyDocumentTheme } from './dom-sync';
import { UI_STYLE_PRESETS } from './schema';
import type { ThemeSettingsStorage } from './storage';
import type { DisplayPreferenceSettings, LayoutPreferenceSettings, ThemePreferenceSettings, ThemeSettings, UiStyleId, UiStylePreset } from './schema';
import type { ReactNode } from 'react';
import type { ConfigProviderProps } from 'antd';

/** 主题配置工厂入参（产品工厂消费这三个维度生成 antd theme） */
export interface ThemeConfigInput {
  colorPrimary: string;
  compact: boolean;
  isDarkMode: boolean;
}

export interface ThemeProviderFactoryOptions {
  /** 产品主题配置工厂（宿主主题包等实现） */
  createThemeConfig: (input: ThemeConfigInput) => ConfigProviderProps['theme'];
  /** 默认设置（含产品主色，来自宿主 schema 绑定） */
  defaults: ThemeSettings;
  /** 存储件（键名绑定的宿主实例） */
  storage: ThemeSettingsStorage;
  /**
   * 视觉风格预设（2026-10-12 theme-abstraction 设计）。**唯一注入面**：缺省
   * UI_STYLE_PRESETS；宿主覆写只打这一处，抽屉等消费方一律从 context 派生，
   * 避免「展示一份、行为另一份」的双源漂移。品牌策略留宿主（如覆写 airy 种子
   * 色保品牌色），kit 不内置。
   */
  uiStylePresets?: ReadonlyArray<UiStylePreset>;
}

export interface ThemeContextValue {
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  updateSettings: (settings: Partial<ThemeSettings>) => void;
  updateThemePreferences: (settings: Partial<ThemePreferenceSettings>) => void;
  updateLayoutPreferences: (settings: Partial<LayoutPreferenceSettings>) => void;
  updateDisplayPreferences: (settings: Partial<DisplayPreferenceSettings>) => void;
  /** 视觉风格轴当前值（读路径缺省 classic，与 themePreferences.uiStyle 同源）：ui-patterns 抽屉「主题」段三字段守卫读的是顶层字段 */
  uiStyle: UiStyleId;
  /** 视觉风格预设（来自工厂注入，抽屉渲染与 applyUiStyle 同源消费） */
  uiStylePresets: ReadonlyArray<UiStylePreset>;
  /** 应用视觉风格预设：写 uiStyle + 种子（机制化「一个动作两件事」，见实现内注释） */
  applyUiStyle: (id: UiStyleId) => void;
  themeConfig: ConfigProviderProps['theme'];
  isDarkMode: boolean;
  systemTheme: 'light' | 'dark';
  themePreferences: ThemePreferenceSettings;
  layoutPreferences: LayoutPreferenceSettings;
  displayPreferences: DisplayPreferenceSettings;
}

interface ThemeProviderProps {
  children: ReactNode;
  defaultSettings?: Partial<ThemeSettings>;
}

function resolveThemeMode(themeMode: ThemeSettings['themeMode'], systemTheme: 'light' | 'dark'): 'light' | 'dark' {
  return themeMode === 'system' ? systemTheme : themeMode;
}

function getThemePreferences(themeSettings: ThemeSettings): ThemePreferenceSettings {
  return {
    themeMode: themeSettings.themeMode,
    colorPrimary: themeSettings.colorPrimary,
    compactAlgorithm: themeSettings.compactAlgorithm,
    // 读路径缺省 classic（红线 1）：存量 defaults/存储无 uiStyle 键时归一解析，
    // 消费方（抽屉选中态等）直接比较即可
    uiStyle: themeSettings.uiStyle ?? 'classic',
  };
}

function getLayoutPreferences(themeSettings: ThemeSettings): LayoutPreferenceSettings {
  return {
    navTheme: themeSettings.navTheme,
    layout: themeSettings.layout,
    navLayout: themeSettings.navLayout,
    contentWidth: themeSettings.contentWidth,
    scrollMode: themeSettings.scrollMode,
    fixedHeader: themeSettings.fixedHeader,
    fixSidebar: themeSettings.fixSidebar,
  };
}

function getDisplayPreferences(themeSettings: ThemeSettings): DisplayPreferenceSettings {
  return {
    grayMode: themeSettings.grayMode,
    colorWeak: themeSettings.colorWeak,
  };
}

/** 系统主题作为外部 store（useSyncExternalStore）：始终在线快照，避免 effect 内同步 setState 的级联渲染 */
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystemTheme(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

function getSystemThemeSnapshot(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light';
}

export function createThemeProvider(options: ThemeProviderFactoryOptions) {
  const { createThemeConfig, defaults, storage } = options;

  // 预设解析在工厂层一次完成（稳定引用）：缺省 kit 注册表，覆写是唯一注入面
  const uiStylePresets = options.uiStylePresets ?? UI_STYLE_PRESETS;

  const ThemeContext = createContext<ThemeContextValue | null>(null);

  function ThemeProvider({ children, defaultSettings: initialSettings }: ThemeProviderProps) {
    const systemTheme = useSyncExternalStore(subscribeSystemTheme, getSystemThemeSnapshot, () => 'light' as const);
    const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => storage.readStoredThemeSettings(initialSettings));

    const themePreferences = useMemo(() => getThemePreferences(themeSettings), [themeSettings]);
    const layoutPreferences = useMemo(() => getLayoutPreferences(themeSettings), [themeSettings]);
    const displayPreferences = useMemo(() => getDisplayPreferences(themeSettings), [themeSettings]);

    const resolvedThemeMode = useMemo(() => resolveThemeMode(themeSettings.themeMode, systemTheme), [themeSettings.themeMode, systemTheme]);

    // 读路径缺省 classic（红线 1）：字段可选，DOM 同步与风格逻辑一律吃解析值
    const resolvedUiStyle = themeSettings.uiStyle ?? 'classic';

    const isDarkMode = resolvedThemeMode === 'dark';

    const themeConfig = useMemo(
      (): ConfigProviderProps['theme'] =>
        createThemeConfig({
          colorPrimary: themeSettings.colorPrimary,
          compact: themeSettings.compactAlgorithm,
          isDarkMode,
        }),
      [themeSettings.colorPrimary, themeSettings.compactAlgorithm, isDarkMode],
    );

    // 依赖 themeSettings：每次设置变化防抖 300ms 后落盘（旧版空依赖只在挂载时写一次）
    useEffect(() => {
      const timeoutId = window.setTimeout(() => {
        storage.persistThemeSettings(themeSettings);
      }, 300);

      return () => window.clearTimeout(timeoutId);
    }, [storage, themeSettings]);

    useEffect(() => {
      applyDocumentTheme(displayPreferences, themeSettings.compactAlgorithm, resolvedThemeMode, resolvedUiStyle);
    }, [displayPreferences, resolvedThemeMode, resolvedUiStyle, themeSettings.compactAlgorithm]);

    // useCallback（空依赖）即稳定引用——setThemeSettings 本身稳定，无需 useRef 保稳（render 期访问 ref 会被 React Compiler 拒绝）
    const updateSettings = useCallback((settings: Partial<ThemeSettings>) => {
      setThemeSettings((previous) => ({
        ...previous,
        ...settings,
      }));
    }, []);

    const updateThemePreferences = useCallback((settings: Partial<ThemePreferenceSettings>) => {
      setThemeSettings((previous) => ({
        ...previous,
        ...settings,
      }));
    }, []);

    const updateLayoutPreferences = useCallback((settings: Partial<LayoutPreferenceSettings>) => {
      setThemeSettings((previous) => ({
        ...previous,
        ...settings,
      }));
    }, []);

    const updateDisplayPreferences = useCallback((settings: Partial<DisplayPreferenceSettings>) => {
      setThemeSettings((previous) => ({
        ...previous,
        ...settings,
      }));
    }, []);

    /**
     * 应用视觉风格预设（机制化「一个动作两件事」，builder-check Q1 裁定 +
     * 2026-10-12 修订）：
     *
     * - 非 classic：当前主色**非种子色**才 stash 快照（保用户自选色；宿主品牌色
     *   恰等于种子色时不留快照，回切不丢色），随后**显式取键**写
     *   uiStyle + colorPrimary + compactAlgorithm（seeds 缺哪个键就不动哪个，不整包
     *   spread）；明暗轴（themeMode）不归风格预设管。
     * - classic：pop 快照（读即清）——有则整组恢复，无则只写 uiStyle，不碰
     *   colorPrimary/compactAlgorithm（红线 2：清存储后直接处于 airy 的回切
     *   不误改宿主品牌色）。
     * - 查无此 preset：无操作（展示与行为同源自 context 注入的 uiStylePresets）。
     */
    const applyUiStyle = useCallback(
      (id: UiStyleId) => {
        const preset = uiStylePresets.find((candidate) => candidate.id === id);

        if (!preset) {
          return;
        }

        if (id === 'classic') {
          // 快照方法可选（存量宿主手搓绑定不带）：缺省按无快照降级，只写 uiStyle
          const snapshot = storage.popUiStyleSnapshot?.() ?? null;

          if (snapshot) {
            updateThemePreferences({ uiStyle: 'classic', colorPrimary: snapshot.colorPrimary, compactAlgorithm: snapshot.compactAlgorithm });
          } else {
            updateThemePreferences({ uiStyle: 'classic' });
          }

          return;
        }

        const seeds = preset.seeds;

        if (!seeds) {
          updateThemePreferences({ uiStyle: preset.id });

          return;
        }

        if (themeSettings.colorPrimary !== seeds.colorPrimary) {
          storage.stashUiStyleSnapshot?.({ colorPrimary: themeSettings.colorPrimary, compactAlgorithm: themeSettings.compactAlgorithm });
        }

        updateThemePreferences({
          uiStyle: preset.id,
          colorPrimary: seeds.colorPrimary,
          ...(seeds.compactAlgorithm === undefined ? {} : { compactAlgorithm: seeds.compactAlgorithm }),
        });
      },
      [storage, themeSettings.colorPrimary, themeSettings.compactAlgorithm, uiStylePresets, updateThemePreferences],
    );

    const contextValue = useMemo<ThemeContextValue>(
      () => ({
        setThemeSettings,
        updateSettings,
        updateThemePreferences,
        updateLayoutPreferences,
        updateDisplayPreferences,
        uiStyle: themePreferences.uiStyle ?? 'classic',
        uiStylePresets,
        applyUiStyle,
        themeConfig,
        isDarkMode,
        systemTheme,
        themePreferences,
        layoutPreferences,
        displayPreferences,
      }),
      [applyUiStyle, displayPreferences, isDarkMode, layoutPreferences, systemTheme, themeConfig, themePreferences, uiStylePresets, updateDisplayPreferences, updateLayoutPreferences, updateSettings, updateThemePreferences],
    );

    return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
  }

  function useThemeContext(): ThemeContextValue {
    const context = useContext(ThemeContext);

    if (!context) {
      throw new Error('useThemeContext must be used within ThemeProvider');
    }

    return context;
  }

  function useOptionalThemeContext(): ThemeContextValue | null {
    return useContext(ThemeContext);
  }

  return { ThemeProvider, useThemeContext, useOptionalThemeContext, defaults };
}
