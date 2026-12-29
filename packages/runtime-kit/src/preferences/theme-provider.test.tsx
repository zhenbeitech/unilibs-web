/**
 * createThemeProvider 视觉风格用例（2026-10-12 theme-abstraction 设计）：
 *
 * - applyUiStyle 一个动作两件事：写 uiStyle + 预设种子（显式取键，不整包 spread）；
 * - 回切恢复：airy 前非种子色先 stash（side-key），classic 时 pop 整组恢复；
 *   无快照（清存储后直接处于 airy）回切只写 uiStyle——不误改 colorPrimary（红线 2）；
 * - 工厂选项 uiStylePresets 是预设的唯一注入面：context 展示与 applyUiStyle 行为同源；
 * - DOM 同步：applyDocumentTheme 增 uiStyle 参数——非 classic 挂 preset.cssScope
 *   dataset，classic 删除（读写缺省 classic，存量宿主零破坏）。
 */

import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { UI_STYLE_PRESETS, createDefaultSettings } from './schema';
import type { ThemeSettings, UiStylePreset } from './schema';
import { BUILTIN_THEME_PACKS } from './theme-packs';
import { createUnilibsThemeConfig } from './theme-config';
import { createThemeSettingsStorage } from './storage';
import { createThemeProvider } from './theme-provider';
import type { ThemeContextValue } from './theme-provider';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

/** 每用例独立键名，防防抖落盘定时器的迟到写回跨用例污染 */
let storageKey: string;

function createHarness(uiStylePresets?: ReadonlyArray<UiStylePreset>) {
  storageKey = `test-theme-provider-${Math.random().toString(36).slice(2)}`;
  const defaults = createDefaultSettings('#1677ff');
  const { ThemeProvider, useThemeContext } = createThemeProvider({
    createThemeConfig: ({ colorPrimary }) => ({ token: { colorPrimary } }),
    defaults,
    storage: createThemeSettingsStorage({ storageKey, defaults }),
    ...(uiStylePresets ? { uiStylePresets } : {}),
  });

  let latest: ThemeContextValue | undefined;

  function Probe() {
    latest = useThemeContext();
    return null;
  }

  function renderProvider() {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
  }

  return { ThemeProvider, renderProvider, current: () => latest! };
}

function seedStoredSettings(settings: Partial<ThemeSettings>) {
  window.localStorage.setItem(storageKey, JSON.stringify({ ...createDefaultSettings('#1677ff'), ...settings }));
}

it('内容宽度独立于主题和导航布局，读取已保存的设置并实时同步', () => {
  const { renderProvider, current } = createHarness();
  seedStoredSettings({ contentWidth: 'Fixed' });
  renderProvider();
  expect(document.documentElement.dataset.contentWidth).toBe('fixed');
  act(() => current().applyUiStyle('airy'));
  act(() => current().updateLayoutPreferences({ navLayout: 'classic' }));
  expect(document.documentElement.dataset.contentWidth).toBe('fixed');
  act(() => current().updateLayoutPreferences({ contentWidth: 'Fluid' }));
  expect(document.documentElement.dataset.contentWidth).toBe('fluid');
});

describe('createThemeProvider · applyUiStyle（机制化「一个动作两件事」）', () => {
  it('应用 airy：dataset 挂 airy，偏好写入种子色 #ff3b5c + 关紧凑', () => {
    const { renderProvider, current } = createHarness();
    renderProvider();

    act(() => current().applyUiStyle('airy'));

    expect(document.documentElement.dataset.uiStyle).toBe('airy');
    expect(current().themePreferences.uiStyle).toBe('airy');
    expect(current().themePreferences.colorPrimary).toBe('#ff3b5c');
    expect(current().themePreferences.compactAlgorithm).toBe(false);
  });

  it('回切 classic：整组恢复 stash 快照（colorPrimary + compactAlgorithm），dataset 删除', () => {
    const { renderProvider, current } = createHarness();
    renderProvider();

    act(() => current().applyUiStyle('airy'));
    act(() => current().applyUiStyle('classic'));

    expect(document.documentElement.dataset.uiStyle).toBeUndefined();
    expect(current().themePreferences.uiStyle).toBe('classic');
    expect(current().themePreferences.colorPrimary).toBe('#1677ff');
    expect(current().themePreferences.compactAlgorithm).toBe(true);
    expect(window.localStorage.getItem(`${storageKey}:ui-style-snapshot`)).toBeNull();
  });

  it('无快照回切（清存储后直接处于 airy）：只写 uiStyle，不碰 colorPrimary/compactAlgorithm（红线 2）', () => {
    const { renderProvider, current } = createHarness();
    seedStoredSettings({ uiStyle: 'airy', colorPrimary: '#ff3b5c', compactAlgorithm: false });
    renderProvider();

    act(() => current().applyUiStyle('classic'));

    expect(current().themePreferences.uiStyle).toBe('classic');
    expect(current().themePreferences.colorPrimary).toBe('#ff3b5c');
    expect(current().themePreferences.compactAlgorithm).toBe(false);
    expect(document.documentElement.dataset.uiStyle).toBeUndefined();
  });

  it('种子色即当前色时应用 airy：不产生快照（宿主品牌色=种子色场景，回切不丢色）', () => {
    const { renderProvider, current } = createHarness();
    seedStoredSettings({ uiStyle: 'classic', colorPrimary: '#ff3b5c', compactAlgorithm: true });
    renderProvider();

    act(() => current().applyUiStyle('airy'));
    act(() => current().applyUiStyle('classic'));

    expect(current().themePreferences.colorPrimary).toBe('#ff3b5c');
    expect(window.localStorage.getItem(`${storageKey}:ui-style-snapshot`)).toBeNull();
  });

  it('未知 id：无操作（注册表查无此 preset 即返回）', () => {
    const { renderProvider, current } = createHarness();
    renderProvider();

    act(() => current().applyUiStyle('nonexistent' as never));

    expect(current().themePreferences.uiStyle).toBe('classic');
    expect(current().themePreferences.colorPrimary).toBe('#1677ff');
  });
});

describe('createThemeProvider · 工厂选项 uiStylePresets（预设唯一注入面）', () => {
  it('缺省暴露 kit 注册表', () => {
    const { renderProvider, current } = createHarness();
    renderProvider();

    expect(current().uiStylePresets).toEqual(UI_STYLE_PRESETS);
  });

  it('覆写后 context 暴露覆写值，applyUiStyle 行为与展示同源（写覆写种子色）', () => {
    const overrides: ReadonlyArray<UiStylePreset> = [
      { id: 'classic', name: '经典' },
      { id: 'airy', name: '明快蓝', cssScope: 'airy', seeds: { colorPrimary: '#1b68eb', compactAlgorithm: false } },
    ];
    const { renderProvider, current } = createHarness(overrides);
    renderProvider();

    expect(current().uiStylePresets).toEqual(overrides);

    act(() => current().applyUiStyle('airy'));

    expect(current().themePreferences.uiStyle).toBe('airy');
    expect(current().themePreferences.colorPrimary).toBe('#1b68eb');
    expect(document.documentElement.dataset.uiStyle).toBe('airy');
  });
});

describe('createThemeProvider · 存量手搓存储绑定（无快照方法，直链零破坏）', () => {
  it('仅读写两件的旧式绑定：applyUiStyle 优雅降级——写种子正常、回切只写 uiStyle 不碰色', () => {
    const defaults = createDefaultSettings('#1677ff');
    const legacy = createThemeSettingsStorage({ storageKey: 'legacy-binding', defaults });
    const { ThemeProvider, useThemeContext } = createThemeProvider({
      createThemeConfig: ({ colorPrimary }) => ({ token: { colorPrimary } }),
      defaults,
      // 某宿主现状：解构工厂产物再手搓字面量，不带快照方法
      storage: { readStoredThemeSettings: legacy.readStoredThemeSettings, persistThemeSettings: legacy.persistThemeSettings },
    });

    let latest: ThemeContextValue | undefined;

    function Probe() {
      latest = useThemeContext();
      return null;
    }

    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );

    act(() => latest!.applyUiStyle('airy'));
    expect(latest!.themePreferences.uiStyle).toBe('airy');
    expect(latest!.themePreferences.colorPrimary).toBe('#ff3b5c');

    act(() => latest!.applyUiStyle('classic'));
    expect(latest!.themePreferences.uiStyle).toBe('classic');
    expect(latest!.themePreferences.colorPrimary).toBe('#ff3b5c');
    expect(latest!.themePreferences.compactAlgorithm).toBe(false);
  });
});

describe('createThemeProvider · uiStyle 读路径缺省（红线 1）', () => {
  it('存量存储无 uiStyle 键：themePreferences.uiStyle 解析为 classic，dataset 不挂', () => {
    const { renderProvider, current } = createHarness();
    seedStoredSettings({});
    renderProvider();

    expect(current().themePreferences.uiStyle).toBe('classic');
    expect(document.documentElement.dataset.uiStyle).toBeUndefined();
  });
});

describe('createThemeProvider · context 顶层 uiStyle（抽屉「主题」段三字段守卫面）', () => {
  it('顶层 uiStyle 与 themePreferences.uiStyle 同源：初始 classic，应用 airy 后翻转', () => {
    const { renderProvider, current } = createHarness();
    renderProvider();

    expect(current().uiStyle).toBe('classic');

    act(() => current().applyUiStyle('airy'));

    expect(current().uiStyle).toBe('airy');
  });
});

describe('createThemeProvider · ThemePack 模式（opt-in）与 legacy 隔离', () => {
  function createThemePackHarness() {
    storageKey = `test-theme-pack-${Math.random().toString(36).slice(2)}`;
    const defaults: ThemeSettings = {
      ...createDefaultSettings('#6c47ff'),
      uiStyle: 'clerk',
      compactAlgorithm: false,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    };
    const { ThemeProvider, useThemeContext } = createThemeProvider({
      createThemeConfig: createUnilibsThemeConfig,
      defaults,
      storage: createThemeSettingsStorage({ storageKey, defaults, migrateOnUpgrade: true }),
      themePacks: BUILTIN_THEME_PACKS,
    });

    let latest: ThemeContextValue | undefined;
    function Probe() {
      latest = useThemeContext();
      return null;
    }
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    return () => latest!;
  }

  it('legacy 模式未传 themePacks 时：themePacks 为 undefined 且不挂 surfaceStyle/density dataset', () => {
    delete document.documentElement.dataset.surfaceStyle;
    delete document.documentElement.dataset.density;
    const { renderProvider, current } = createHarness();
    renderProvider();

    expect(current().themePacks).toBeUndefined();
    expect(document.documentElement.dataset.surfaceStyle).toBeUndefined();
    expect(document.documentElement.dataset.density).toBeUndefined();
  });

  it('ThemePack 模式下切 pack 始终应用目标 pack.defaults（含切到 classic），resetThemeOverrides 恢复当前 pack 默认', () => {
    const current = createThemePackHarness();
    expect(current().uiStyle).toBe('clerk');
    expect(document.documentElement.dataset.uiStyle).toBe('clerk');
    expect(document.documentElement.dataset.surfaceStyle).toBe('bordered');
    expect(document.documentElement.dataset.density).toBe('comfortable');

    act(() => current().applyUiStyle('stripe'));
    expect(current().uiStyle).toBe('stripe');
    expect(current().themePreferences.colorPrimary).toBe('#635bff');
    expect(current().themePreferences.surfaceStyle).toBe('elevated');
    expect(document.documentElement.dataset.uiStyle).toBe('stripe');
    expect(document.documentElement.dataset.surfaceStyle).toBe('elevated');

    // 用户自定义微调后再一键恢复当前主题默认
    act(() => current().updateThemePreferences({ colorPrimary: '#7c3aed', radiusPreset: 'sharp', density: 'compact' }));
    expect(current().themePreferences.compactAlgorithm).toBe(true);
    expect(current().themePreferences.radiusPreset).toBe('sharp');

    act(() => current().resetThemeOverrides());
    expect(current().themePreferences.colorPrimary).toBe('#635bff');
    expect(current().themePreferences.radiusPreset).toBe('round');
    expect(current().themePreferences.density).toBe('comfortable');
    expect(current().themePreferences.compactAlgorithm).toBe(false);

    // 切到 classic 无条件应用 classic.defaults（不走旧快照红线 2）
    act(() => current().applyUiStyle('classic'));
    expect(current().uiStyle).toBe('classic');
    expect(current().themePreferences.colorPrimary).toBe('#1677ff');
    expect(current().themePreferences.density).toBe('compact');
    expect(current().themePreferences.radiusPreset).toBe('sharp');

    // 导入 profile 生效
    act(() =>
      current().applyThemeProfile({
        uiStyle: 'linear',
        themeMode: 'dark',
        colorPrimary: '#18181b',
        density: 'spacious',
        radiusPreset: 'sharp',
        surfaceStyle: 'bordered',
      }),
    );
    expect(current().uiStyle).toBe('linear');
    expect(current().isDarkMode).toBe(true);
    expect(current().themePreferences.colorPrimary).toBe('#18181b');
    expect(current().exportCurrentThemeProfile().uiStyle).toBe('linear');
  });

  it('applyThemeProfile 省略 uiStyle 时保留用户既有微调字段，不回落覆盖为 activeThemePack.defaults', () => {
    const current = createThemePackHarness();
    act(() => current().updateThemePreferences({ colorPrimary: '#7c3aed', radiusPreset: 'round', density: 'compact', surfaceStyle: 'elevated' }));

    // 仅导入 themeMode，不携带 uiStyle：既有微调必须完整保留
    act(() => current().applyThemeProfile({ themeMode: 'dark' }));
    expect(current().isDarkMode).toBe(true);
    expect(current().themePreferences.colorPrimary).toBe('#7c3aed');
    expect(current().themePreferences.radiusPreset).toBe('round');
    expect(current().themePreferences.density).toBe('compact');
    expect(current().themePreferences.surfaceStyle).toBe('elevated');
  });

  it('externalThemeProfile 作为默认层注入：本地已有用户偏好时用户偏好赢；异步到达且无本地偏好时自动生效', () => {
    const keyWithStored = `test-ext-stored-${Math.random().toString(36).slice(2)}`;
    const defaults: ThemeSettings = {
      ...createDefaultSettings('#4f46e5'),
      uiStyle: 'linear',
      compactAlgorithm: false,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    };
    window.localStorage.setItem(
      keyWithStored,
      JSON.stringify({ ...defaults, uiStyle: 'studio', colorPrimary: '#7c3aed' }),
    );
    const { ThemeProvider: StoredProvider, useThemeContext: useStored } = createThemeProvider({
      createThemeConfig: createUnilibsThemeConfig,
      defaults,
      storage: createThemeSettingsStorage({ storageKey: keyWithStored, defaults, migrateOnUpgrade: true }),
      themePacks: BUILTIN_THEME_PACKS,
    });
    let storedCtx: ThemeContextValue | undefined;
    function StoredProbe() {
      storedCtx = useStored();
      return null;
    }
    render(
      <StoredProvider externalThemeProfile={{ uiStyle: 'airy', colorPrimary: '#e11d48' }}>
        <StoredProbe />
      </StoredProvider>,
    );
    // 已持久化的用户偏好优先于 externalThemeProfile
    expect(storedCtx!.uiStyle).toBe('studio');
    expect(storedCtx!.themePreferences.colorPrimary).toBe('#7c3aed');
    window.localStorage.removeItem(keyWithStored);

    // 异步 post-mount 注入：本地尚无用户存储时，externalThemeProfile 更新应生效
    const keyAsync = `test-ext-async-${Math.random().toString(36).slice(2)}`;
    const { ThemeProvider: AsyncProvider, useThemeContext: useAsync } = createThemeProvider({
      createThemeConfig: createUnilibsThemeConfig,
      defaults,
      storage: createThemeSettingsStorage({ storageKey: keyAsync, defaults, migrateOnUpgrade: true }),
      themePacks: BUILTIN_THEME_PACKS,
    });
    let asyncCtx: ThemeContextValue | undefined;
    function AsyncProbe() {
      asyncCtx = useAsync();
      return null;
    }
    const { rerender } = render(
      <AsyncProvider>
        <AsyncProbe />
      </AsyncProvider>,
    );
    expect(asyncCtx!.uiStyle).toBe('linear');

    rerender(
      <AsyncProvider externalThemeProfile={{ uiStyle: 'stripe', colorPrimary: '#635bff' }}>
        <AsyncProbe />
      </AsyncProvider>,
    );
    expect(asyncCtx!.uiStyle).toBe('stripe');
    expect(asyncCtx!.themePreferences.colorPrimary).toBe('#635bff');
    window.localStorage.removeItem(keyAsync);
  });
});

it('binds the theme and navigation to one document without persisting transient flags', async () => {
  const { createConsolePreferences } = await import('./console-preferences');
  const { createPerModeLayoutStore } = await import('../stores/layout-store');
  const defaults = createDefaultSettings('#1677ff');
  const preferences = createConsolePreferences({
    defaults, storageKey: 'test:console', shellModes: ['kit'], defaultShellMode: 'kit',
    allowedPackIds: BUILTIN_THEME_PACKS.map(pack => pack.id),
  });
  const nav = createPerModeLayoutStore({ preferences });
  const { ThemeProvider, useThemeContext } = createThemeProvider({
    defaults, preferences, themePacks: BUILTIN_THEME_PACKS, createThemeConfig: createUnilibsThemeConfig,
  });
  let current!: ThemeContextValue;
  function Reader() {
    current = useThemeContext();
    return null;
  }
  render(<ThemeProvider><Reader /></ThemeProvider>);
  nav.setSettingsOpen(true);
  nav.setSidebarOpen(true);
  expect(localStorage.length).toBe(0);
  act(() => current.updateLayoutPreferences({ contentWidth: 'Fixed' }));
  act(() => nav.setNavCollapsed('classic', true));
  expect(document.documentElement.dataset.contentWidth).toBe('fixed');
  expect(JSON.parse(localStorage.getItem('test:console')!)).toEqual(preferences.getSnapshot());
  expect(preferences.getSnapshot().layout.perMode.classic.collapse).toBe(true);
  const exported = JSON.stringify(preferences.getSnapshot());
  act(() => preferences.reset());
  expect(nav.layoutStore.state.perMode.classic.collapse).toBe(false);
  expect(nav.layoutStore.state.isSettingsOpen).toBe(true);
  expect(document.documentElement.dataset.contentWidth).toBe('fluid');
  act(() => { preferences.importJSON(exported); });
  expect(nav.layoutStore.state.perMode.classic.collapse).toBe(true);
  expect(document.documentElement.dataset.contentWidth).toBe('fixed');
  nav.dispose();
});
