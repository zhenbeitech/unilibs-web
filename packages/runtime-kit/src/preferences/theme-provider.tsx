/**
 * 主题 Provider 工厂（@zhenbei/unilibs-runtime-kit · preferences）
 *
 * 支持双轨运行以保证家族向后兼容：
 * - Legacy 轨（未传 themePacks）：100% 保留既有 UI_STYLE_PRESETS + stash/pop 快照红线 2。
 * - ThemePack 轨（opt-in 传入 themePacks）：启用声明式 ThemePack + 圆角/密度/表面材质三轴微调、
 *   一键恢复当前主题默认（resetThemeOverrides）、可移植配置导入/导出与外部默认主题注入。
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { applyDocumentTheme } from './dom-sync';
import { exportThemeProfile } from './profile-serialization';
import { UI_STYLE_PRESETS } from './schema';
import { findThemePack } from './theme-packs';
import type { ThemeConfigInput } from './theme-config';
import type { ConsolePreferenceStore } from './console-preferences';
import type { ThemeSettingsStorage } from './storage';
import type {
  DisplayPreferenceSettings,
  LayoutPreferenceSettings,
  PortableThemeProfile,
  ThemePack,
  ThemePreferenceSettings,
  ThemeSettings,
  UiDensity,
  UiStyleId,
  UiStylePreset,
} from './schema';
import type { ReactNode } from 'react';
import type { ConfigProviderProps } from 'antd';

export type { ThemeConfigInput } from './theme-config';

export type ThemeProviderFactoryOptions = {
  /** 产品主题配置工厂（宿主主题包或 createUnilibsThemeConfig） */
  createThemeConfig: (input: ThemeConfigInput) => ConfigProviderProps['theme'];
  /** 默认设置（含产品主色，来自宿主 schema 绑定） */
  defaults: ThemeSettings;
  /** Legacy 视觉风格预设（未传 themePacks 时使用） */
  uiStylePresets?: ReadonlyArray<UiStylePreset>;
  /**
   * 声明式主题包注册表（opt-in）。传入后启用 ThemePack 轨：
   * SettingsDrawer 展示主题预览与三轴微调，切换主题包应用目标 pack.defaults。
   */
  themePacks?: ReadonlyArray<ThemePack>;
} & (
  | { preferences: ConsolePreferenceStore; storage?: never }
  | { storage: ThemeSettingsStorage; preferences?: never }
);

export interface ThemeContextValue {
  setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>>;
  updateSettings: (settings: Partial<ThemeSettings>) => void;
  updateThemePreferences: (settings: Partial<ThemePreferenceSettings>) => void;
  updateLayoutPreferences: (settings: Partial<LayoutPreferenceSettings>) => void;
  updateDisplayPreferences: (settings: Partial<DisplayPreferenceSettings>) => void;
  uiStyle: UiStyleId;
  uiStylePresets: ReadonlyArray<UiStylePreset>;
  /** 仅在 ThemePack 轨（opt-in）有值；legacy 宿主为 undefined */
  themePacks?: ReadonlyArray<ThemePack>;
  /** 当前生效的 ThemePack（仅 ThemePack 轨有值） */
  activeThemePack?: ThemePack;
  applyUiStyle: (id: UiStyleId) => void;
  /** 将主色/圆角/密度/表面材质重置为当前主题包默认 */
  resetThemeOverrides: () => void;
  /** 应用导入或外部下发的可移植主题配置 */
  applyThemeProfile: (profile: Partial<PortableThemeProfile>) => void;
  /** 导出当前可移植主题配置 JSON 对象 */
  exportCurrentThemeProfile: () => PortableThemeProfile;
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
  /** 可选外部/租户默认主题配置（在本地无覆盖或初始化时作为默认基线） */
  externalThemeProfile?: Partial<PortableThemeProfile>;
}

function resolveThemeMode(themeMode: ThemeSettings['themeMode'], systemTheme: 'light' | 'dark'): 'light' | 'dark' {
  return themeMode === 'system' ? systemTheme : themeMode;
}

function getThemePreferences(themeSettings: ThemeSettings): ThemePreferenceSettings {
  return {
    themeMode: themeSettings.themeMode,
    colorPrimary: themeSettings.colorPrimary,
    compactAlgorithm: themeSettings.compactAlgorithm,
    uiStyle: themeSettings.uiStyle ?? 'classic',
    ...(themeSettings.density !== undefined ? { density: themeSettings.density } : {}),
    ...(themeSettings.radiusPreset !== undefined ? { radiusPreset: themeSettings.radiusPreset } : {}),
    ...(themeSettings.surfaceStyle !== undefined ? { surfaceStyle: themeSettings.surfaceStyle } : {}),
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

function themePacksToPresets(packs: ReadonlyArray<ThemePack>): ReadonlyArray<UiStylePreset> {
  return packs.map((pack) => ({
    id: pack.id,
    name: pack.name,
    cssScope: pack.cssScope,
    seeds: {
      colorPrimary: pack.defaults.colorPrimary,
      compactAlgorithm: pack.defaults.density === 'compact',
    },
  }));
}

function profileToPartialSettings(profile?: Partial<PortableThemeProfile>): Partial<ThemeSettings> | undefined {
  if (!profile) {
    return undefined;
  }
  return {
    ...(profile.uiStyle !== undefined ? { uiStyle: profile.uiStyle } : {}),
    ...(profile.themeMode !== undefined ? { themeMode: profile.themeMode } : {}),
    ...(profile.colorPrimary !== undefined ? { colorPrimary: profile.colorPrimary } : {}),
    ...(profile.density !== undefined ? { density: profile.density, compactAlgorithm: profile.density === 'compact' } : {}),
    ...(profile.radiusPreset !== undefined ? { radiusPreset: profile.radiusPreset } : {}),
    ...(profile.surfaceStyle !== undefined ? { surfaceStyle: profile.surfaceStyle } : {}),
    ...(profile.navTheme !== undefined ? { navTheme: profile.navTheme } : {}),
    ...(profile.navLayout !== undefined ? { navLayout: profile.navLayout } : {}),
  };
}

export function createThemeProvider(options: ThemeProviderFactoryOptions) {
  const { createThemeConfig, defaults, storage, preferences, themePacks } = options;
  const isThemePackMode = Boolean(themePacks && themePacks.length > 0);
  const uiStylePresets = isThemePackMode && themePacks ? themePacksToPresets(themePacks) : (options.uiStylePresets ?? UI_STYLE_PRESETS);

  const ThemeContext = createContext<ThemeContextValue | null>(null);

  function useLocalSettings(storage: ThemeSettingsStorage, initialSettings?: Partial<ThemeSettings>, externalThemeProfile?: Partial<PortableThemeProfile>) {
    const hasStoredOnMountRef = useRef<boolean | null>(null);
    if (hasStoredOnMountRef.current === null) {
      hasStoredOnMountRef.current = storage.hasStoredThemeSettings?.() ?? false;
    }
    const userCustomizedRef = useRef(false);

    const [themeSettings, setThemeSettingsState] = useState<ThemeSettings>(() =>
      storage.readStoredThemeSettings(initialSettings, profileToPartialSettings(externalThemeProfile)),
    );

    const setThemeSettings: React.Dispatch<React.SetStateAction<ThemeSettings>> = useCallback((next) => {
      userCustomizedRef.current = true;
      setThemeSettingsState(next);
    }, []);

    // 外部/租户默认配置异步到达时，若用户既无历史持久化偏好也未在本次会话主动微调，则作为默认层注入
    useEffect(() => {
      if (!externalThemeProfile || hasStoredOnMountRef.current || userCustomizedRef.current) {
        return;
      }
      const externalPartial = profileToPartialSettings(externalThemeProfile);
      if (!externalPartial) {
        return;
      }
      setThemeSettingsState((previous) => {
        const targetPack =
          isThemePackMode && themePacks && externalThemeProfile.uiStyle
            ? findThemePack(themePacks, externalThemeProfile.uiStyle)
            : undefined;
        return {
          ...previous,
          ...(targetPack
            ? {
                colorPrimary: targetPack.defaults.colorPrimary,
                density: targetPack.defaults.density,
                compactAlgorithm: targetPack.defaults.density === 'compact',
                radiusPreset: targetPack.defaults.radiusPreset,
                surfaceStyle: targetPack.defaults.surfaceStyle,
              }
            : {}),
          ...externalPartial,
        };
      });
    }, [externalThemeProfile]);

    useEffect(() => {
      const timeoutId = window.setTimeout(() => {
        storage.persistThemeSettings(themeSettings);
      }, 300);

      return () => window.clearTimeout(timeoutId);
    }, [themeSettings]);

    return [themeSettings, setThemeSettings] as const;
  }

  // Choose once per factory. A console document owns the state, defaults and persistence.
  const useSettings = preferences
    ? function useConsoleSettings() {
        const { subscribe, getThemeSnapshot, getServerThemeSnapshot, updateTheme } = preferences;
        return [useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot), updateTheme] as const;
      }
    : function useStoredSettings(initial?: Partial<ThemeSettings>, external?: Partial<PortableThemeProfile>) {
        return useLocalSettings(storage, initial, external);
      };

  function ThemeProvider({ children, defaultSettings: initialSettings, externalThemeProfile }: ThemeProviderProps) {
    const systemTheme = useSyncExternalStore(subscribeSystemTheme, getSystemThemeSnapshot, () => 'light' as const);
    const [themeSettings, setThemeSettings] = useSettings(initialSettings, externalThemeProfile);

    const themePreferences = useMemo(() => getThemePreferences(themeSettings), [themeSettings]);
    const layoutPreferences = useMemo(() => getLayoutPreferences(themeSettings), [themeSettings]);
    const displayPreferences = useMemo(() => getDisplayPreferences(themeSettings), [themeSettings]);

    const resolvedThemeMode = useMemo(() => resolveThemeMode(themeSettings.themeMode, systemTheme), [themeSettings.themeMode, systemTheme]);
    const resolvedUiStyle = themeSettings.uiStyle ?? 'classic';
    const isDarkMode = resolvedThemeMode === 'dark';

    const activeThemePack = useMemo(
      () => (isThemePackMode && themePacks ? (findThemePack(themePacks, resolvedUiStyle) ?? themePacks[0]) : undefined),
      [resolvedUiStyle],
    );

    const resolvedDensity: UiDensity | undefined = isThemePackMode
      ? (themeSettings.density ?? (themeSettings.compactAlgorithm ? 'compact' : activeThemePack?.defaults.density ?? 'comfortable'))
      : undefined;
    const resolvedRadiusPreset = isThemePackMode ? (themeSettings.radiusPreset ?? activeThemePack?.defaults.radiusPreset) : undefined;
    const resolvedSurfaceStyle = isThemePackMode ? (themeSettings.surfaceStyle ?? activeThemePack?.defaults.surfaceStyle) : undefined;

    const themeConfig = useMemo(
      (): ConfigProviderProps['theme'] =>
        createThemeConfig({
          colorPrimary: themeSettings.colorPrimary,
          compact: isThemePackMode ? resolvedDensity === 'compact' : themeSettings.compactAlgorithm,
          isDarkMode,
          ...(isThemePackMode
            ? {
                themePack: activeThemePack,
                density: resolvedDensity,
                radiusPreset: resolvedRadiusPreset,
                surfaceStyle: resolvedSurfaceStyle,
              }
            : {}),
        }),
      [
        activeThemePack,
        isDarkMode,
        resolvedDensity,
        resolvedRadiusPreset,
        resolvedSurfaceStyle,
        themeSettings.colorPrimary,
        themeSettings.compactAlgorithm,
      ],
    );

    useEffect(() => {
      applyDocumentTheme(
        displayPreferences,
        isThemePackMode ? resolvedDensity === 'compact' : themeSettings.compactAlgorithm,
        resolvedThemeMode,
        resolvedUiStyle,
        {
          contentWidth: layoutPreferences.contentWidth,
          themePacks: isThemePackMode ? themePacks : undefined,
          surfaceStyle: resolvedSurfaceStyle,
          density: resolvedDensity,
        },
      );
    }, [displayPreferences, layoutPreferences.contentWidth, resolvedDensity, resolvedSurfaceStyle, resolvedThemeMode, resolvedUiStyle, themeSettings.compactAlgorithm]);

    const updateSettings = useCallback((settings: Partial<ThemeSettings>) => {
      setThemeSettings((previous) => {
        const next: ThemeSettings = { ...previous, ...settings };
        if (settings.density !== undefined && settings.compactAlgorithm === undefined) {
          next.compactAlgorithm = settings.density === 'compact';
        } else if (settings.compactAlgorithm !== undefined && settings.density === undefined && isThemePackMode) {
          next.density = settings.compactAlgorithm ? 'compact' : 'comfortable';
        }
        return next;
      });
    }, []);

    const updateThemePreferences = useCallback((settings: Partial<ThemePreferenceSettings>) => {
      setThemeSettings((previous) => {
        const next: ThemeSettings = { ...previous, ...settings };
        if (settings.density !== undefined && settings.compactAlgorithm === undefined) {
          next.compactAlgorithm = settings.density === 'compact';
        } else if (settings.compactAlgorithm !== undefined && settings.density === undefined && isThemePackMode) {
          next.density = settings.compactAlgorithm ? 'compact' : 'comfortable';
        }
        return next;
      });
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

    const applyUiStyle = useCallback(
      (id: UiStyleId) => {
        if (isThemePackMode && themePacks) {
          const pack = findThemePack(themePacks, id);
          if (!pack) {
            return;
          }
          updateThemePreferences({
            uiStyle: pack.id,
            colorPrimary: pack.defaults.colorPrimary,
            density: pack.defaults.density,
            compactAlgorithm: pack.defaults.density === 'compact',
            radiusPreset: pack.defaults.radiusPreset,
            surfaceStyle: pack.defaults.surfaceStyle,
          });
          return;
        }

        const preset = uiStylePresets.find((candidate) => candidate.id === id);

        if (!preset) {
          return;
        }

        if (id === 'classic') {
          const snapshot = storage?.popUiStyleSnapshot?.() ?? null;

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
          storage?.stashUiStyleSnapshot?.({ colorPrimary: themeSettings.colorPrimary, compactAlgorithm: themeSettings.compactAlgorithm });
        }

        updateThemePreferences({
          uiStyle: preset.id,
          colorPrimary: seeds.colorPrimary,
          ...(seeds.compactAlgorithm === undefined ? {} : { compactAlgorithm: seeds.compactAlgorithm }),
        });
      },
      [themeSettings.colorPrimary, themeSettings.compactAlgorithm, updateThemePreferences],
    );

    const resetThemeOverrides = useCallback(() => {
      if (activeThemePack) {
        updateThemePreferences({
          colorPrimary: activeThemePack.defaults.colorPrimary,
          density: activeThemePack.defaults.density,
          compactAlgorithm: activeThemePack.defaults.density === 'compact',
          radiusPreset: activeThemePack.defaults.radiusPreset,
          surfaceStyle: activeThemePack.defaults.surfaceStyle,
        });
        return;
      }

      updateThemePreferences({
        colorPrimary: defaults.colorPrimary,
        compactAlgorithm: defaults.compactAlgorithm,
      });
    }, [activeThemePack, updateThemePreferences]);

    const applyThemeProfile = useCallback(
      (profile: Partial<PortableThemeProfile>) => {
        setThemeSettings((previous) => {
          // 仅当 profile 显式切换 uiStyle 且命中 ThemePack 时，以目标 pack.defaults 补齐未指明的字段；
          // 若省略 uiStyle，则保持用户既有微调值，只覆盖 profile 中显式出现的字段。
          const targetPack =
            isThemePackMode && themePacks && profile.uiStyle !== undefined ? findThemePack(themePacks, profile.uiStyle) : undefined;
          const nextDensity = profile.density ?? targetPack?.defaults.density;
          return {
            ...previous,
            ...(profile.uiStyle !== undefined ? { uiStyle: profile.uiStyle } : {}),
            ...(profile.themeMode !== undefined ? { themeMode: profile.themeMode } : {}),
            ...(profile.colorPrimary !== undefined
              ? { colorPrimary: profile.colorPrimary }
              : targetPack
                ? { colorPrimary: targetPack.defaults.colorPrimary }
                : {}),
            ...(nextDensity !== undefined ? { density: nextDensity, compactAlgorithm: nextDensity === 'compact' } : {}),
            ...(profile.radiusPreset !== undefined
              ? { radiusPreset: profile.radiusPreset }
              : targetPack
                ? { radiusPreset: targetPack.defaults.radiusPreset }
                : {}),
            ...(profile.surfaceStyle !== undefined
              ? { surfaceStyle: profile.surfaceStyle }
              : targetPack
                ? { surfaceStyle: targetPack.defaults.surfaceStyle }
                : {}),
            ...(profile.navTheme !== undefined ? { navTheme: profile.navTheme } : {}),
            ...(profile.navLayout !== undefined ? { navLayout: profile.navLayout } : {}),
          };
        });
      },
      [setThemeSettings],
    );

    const exportCurrentThemeProfile = useCallback(() => exportThemeProfile(themeSettings), [themeSettings]);

    const contextValue = useMemo<ThemeContextValue>(
      () => ({
        setThemeSettings,
        updateSettings,
        updateThemePreferences,
        updateLayoutPreferences,
        updateDisplayPreferences,
        uiStyle: themePreferences.uiStyle ?? 'classic',
        uiStylePresets,
        ...(isThemePackMode ? { themePacks, activeThemePack } : {}),
        applyUiStyle,
        resetThemeOverrides,
        applyThemeProfile,
        exportCurrentThemeProfile,
        themeConfig,
        isDarkMode,
        systemTheme,
        themePreferences,
        layoutPreferences,
        displayPreferences,
      }),
      [
        activeThemePack,
        applyThemeProfile,
        applyUiStyle,
        displayPreferences,
        exportCurrentThemeProfile,
        isDarkMode,
        layoutPreferences,
        resetThemeOverrides,
        systemTheme,
        themeConfig,
        themePreferences,
        updateDisplayPreferences,
        updateLayoutPreferences,
        updateSettings,
        updateThemePreferences,
      ],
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
