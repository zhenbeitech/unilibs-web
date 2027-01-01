import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { resolveIsDarkMode, syncShadcnThemeToDom } from './dom-sync';
import { readShadcnThemeSettings, writeShadcnThemeSettings } from './storage';
import {
  DEFAULT_SHADCN_THEME_SETTINGS,
  SHADCN_THEME_PACKS,
  coerceShadcnThemeSettings,
  getShadcnThemePack,
  type ShadcnNavLayoutMode,
  type ShadcnThemePack,
  type ShadcnThemeSettings,
  type ShadcnUiStyleId,
} from './theme-packs';

export interface ShadcnThemeContextValue {
  settings: ShadcnThemeSettings;
  isDarkMode: boolean;
  uiStyle: ShadcnUiStyleId;
  navLayout: ShadcnNavLayoutMode;
  activePack: ShadcnThemePack;
  themePacks: ReadonlyArray<ShadcnThemePack>;
  themePreferences: Pick<ShadcnThemeSettings, 'themeMode' | 'colorPrimary' | 'radiusPreset' | 'density' | 'surfaceStyle' | 'uiStyle'>;
  layoutPreferences: Pick<ShadcnThemeSettings, 'navLayout' | 'contentWidth'>;
  applyUiStyle: (packId: ShadcnUiStyleId) => void;
  updateThemePreferences: (patch: Partial<ShadcnThemeSettings>) => void;
  updateLayoutPreferences: (patch: Partial<Pick<ShadcnThemeSettings, 'navLayout' | 'contentWidth'>>) => void;
  importSettingsJson: (json: string) => { ok: true } | { ok: false; error: string };
  exportSettingsJson: () => string;
  resetSettings: () => void;
}

export interface CreateShadcnThemeProviderOptions {
  storageKey: string;
  defaults?: Partial<ShadcnThemeSettings>;
  themePacks?: ReadonlyArray<ShadcnThemePack>;
}

export function createShadcnThemeProvider(options: CreateShadcnThemeProviderOptions) {
  const mergedDefaults: ShadcnThemeSettings = {
    ...DEFAULT_SHADCN_THEME_SETTINGS,
    ...options.defaults,
  };
  const packs = options.themePacks ?? SHADCN_THEME_PACKS;
  const ThemeContext = createContext<ShadcnThemeContextValue | null>(null);

  function ThemeProvider({ children }: { children: ReactNode }) {
    const [settings, setSettings] = useState<ShadcnThemeSettings>(() =>
      readShadcnThemeSettings(options.storageKey, mergedDefaults),
    );
    const [systemDark, setSystemDark] = useState<boolean>(() => resolveIsDarkMode('system'));

    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }, []);

    const isDarkMode = settings.themeMode === 'system' ? systemDark : settings.themeMode === 'dark';

    useEffect(() => {
      syncShadcnThemeToDom(settings, isDarkMode);
      writeShadcnThemeSettings(options.storageKey, settings);
    }, [settings, isDarkMode]);

    const applyUiStyle = useCallback((packId: ShadcnUiStyleId) => {
      const pack = getShadcnThemePack(packId);
      setSettings((prev) => ({
        ...prev,
        uiStyle: pack.id,
        colorPrimary: pack.defaults.colorPrimary,
        radiusPreset: pack.defaults.radiusPreset,
        density: pack.defaults.density,
        surfaceStyle: pack.defaults.surfaceStyle,
      }));
    }, []);

    const updateThemePreferences = useCallback((patch: Partial<ShadcnThemeSettings>) => {
      setSettings((prev) => coerceShadcnThemeSettings({ ...prev, ...patch }, mergedDefaults));
    }, []);

    const updateLayoutPreferences = useCallback((patch: Partial<Pick<ShadcnThemeSettings, 'navLayout' | 'contentWidth'>>) => {
      setSettings((prev) => coerceShadcnThemeSettings({ ...prev, ...patch }, mergedDefaults));
    }, []);

    const importSettingsJson = useCallback((json: string): { ok: true } | { ok: false; error: string } => {
      try {
        const parsed = JSON.parse(json) as unknown;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: '配置必须是合法的 JSON 对象' };
        }
        setSettings(coerceShadcnThemeSettings(parsed, mergedDefaults));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'JSON 解析失败' };
      }
    }, []);

    const exportSettingsJson = useCallback(() => JSON.stringify(settings, null, 2), [settings]);

    const resetSettings = useCallback(() => {
      setSettings({ ...mergedDefaults });
    }, []);

    const value = useMemo<ShadcnThemeContextValue>(() => {
      const activePack = getShadcnThemePack(settings.uiStyle);
      return {
        settings,
        isDarkMode,
        uiStyle: settings.uiStyle,
        navLayout: settings.navLayout,
        activePack,
        themePacks: packs,
        themePreferences: {
          themeMode: settings.themeMode,
          colorPrimary: settings.colorPrimary,
          radiusPreset: settings.radiusPreset,
          density: settings.density,
          surfaceStyle: settings.surfaceStyle,
          uiStyle: settings.uiStyle,
        },
        layoutPreferences: {
          navLayout: settings.navLayout,
          contentWidth: settings.contentWidth,
        },
        applyUiStyle,
        updateThemePreferences,
        updateLayoutPreferences,
        importSettingsJson,
        exportSettingsJson,
        resetSettings,
      };
    }, [applyUiStyle, exportSettingsJson, importSettingsJson, isDarkMode, resetSettings, settings, updateLayoutPreferences, updateThemePreferences]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
  }

  function useThemeContext(): ShadcnThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
      throw new Error('useThemeContext must be used inside ThemeProvider');
    }
    return ctx;
  }

  function useOptionalThemeContext(): ShadcnThemeContextValue | null {
    return useContext(ThemeContext);
  }

  return { ThemeProvider, useThemeContext, useOptionalThemeContext };
}
