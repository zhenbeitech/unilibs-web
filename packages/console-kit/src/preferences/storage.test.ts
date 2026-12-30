/**
 * createThemeSettingsStorage 迁移读路径用例（2026-09-24 nav-layouts 设计 §6.2/§十三）：
 * side/mix/top 三映射、无旧键不注入、显式 navLayout 恒优先于迁移值、坏 JSON 回落。
 *
 * 一次性纠偏用例（2026-09-25 settingsVersion 机制）：窗口期机器写回
 * {layout:'side', navLayout:'classic'}（无版本标记）卡死 classic——读路径按现行映射
 * 重推导为 mixed；带版本标记 / rail/workspace 特例 / 未来代一律不动；写路径盖章。
 */

import { afterEach, describe, expect, it } from 'vitest';

import { THEME_SETTINGS_STORAGE_VERSION, createDefaultSettings } from './schema';
import { createThemeSettingsStorage } from './storage';

const STORAGE_KEY = 'test-theme-settings-nav-layouts';
const SNAPSHOT_KEY = `${STORAGE_KEY}:ui-style-snapshot`;
const defaults = createDefaultSettings('#1677ff');

function createStorage() {
  return createThemeSettingsStorage({ storageKey: STORAGE_KEY, defaults });
}

function seedStored(value: unknown) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

afterEach(() => {
  window.localStorage.clear();
});

describe('createThemeSettingsStorage · navLayout 迁移读路径', () => {
  it('旧 layout:side → navLayout mixed（2026-09-25 二次修订），旧键原样保留（标弃用不删除）', () => {
    seedStored({ layout: 'side' });
    const settings = createStorage().readStoredThemeSettings();
    expect(settings.navLayout).toBe('mixed');
    expect(settings.layout).toBe('side');
  });

  it('旧 layout:mix → mixed；旧 layout:top → top', () => {
    seedStored({ layout: 'mix' });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('mixed');

    window.localStorage.clear();
    seedStored({ layout: 'top' });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('top');
  });

  it('无旧键（存量数据无 layout）不注入迁移值，navLayout 落默认值', () => {
    seedStored({ themeMode: 'dark' });
    const settings = createStorage().readStoredThemeSettings();
    expect(settings.themeMode).toBe('dark');
    expect(settings.navLayout).toBe(defaults.navLayout);
  });

  it('空存储直接回落默认值', () => {
    expect(createStorage().readStoredThemeSettings()).toEqual(defaults);
  });

  it('存储内显式 navLayout 恒优先于旧 layout 迁移值', () => {
    seedStored({ layout: 'mix', navLayout: 'top' });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('top');
  });

  it('initialSettings 显式 navLayout 优先于迁移值', () => {
    seedStored({ layout: 'mix' });
    const settings = createStorage().readStoredThemeSettings({ navLayout: 'classic' });
    expect(settings.navLayout).toBe('classic');
  });

  it('坏 JSON 吞错回落默认值', () => {
    window.localStorage.setItem(STORAGE_KEY, '{oops');
    expect(createStorage().readStoredThemeSettings()).toEqual(defaults);
  });

  it('写路径整体写回：persist 后读到最新 navLayout（旧 layout 键残留无害）', () => {
    seedStored({ layout: 'mix' });
    const storage = createStorage();
    storage.persistThemeSettings({ ...defaults, navLayout: 'mixed' });

    const settings = storage.readStoredThemeSettings();
    expect(settings.navLayout).toBe('mixed');
    expect(settings.layout).toBe(defaults.layout);
  });
});

describe('createThemeSettingsStorage · 一次性纠偏（settingsVersion）', () => {
  it('卡死用例：窗口期机器写回 {layout:"side", navLayout:"classic"}（无版本标记）→ 纠偏为 mixed，旧键原样保留、其余字段不扰动', () => {
    seedStored({
      themeMode: 'dark',
      navTheme: 'light',
      colorPrimary: '#1677ff',
      layout: 'side',
      navLayout: 'classic',
      contentWidth: 'Fluid',
      fixedHeader: false,
      fixSidebar: true,
      colorWeak: false,
      grayMode: false,
      compactAlgorithm: true,
    });

    const settings = createStorage().readStoredThemeSettings();
    expect(settings.navLayout).toBe('mixed');
    expect(settings.layout).toBe('side'); // 旧键永不删除（加法式契约）
    expect(settings.themeMode).toBe('dark');
    expect(settings.colorPrimary).toBe('#1677ff');
    expect(settings.grayMode).toBe(false);
  });

  it('版本化主动选择保留：{layout:"side", navLayout:"classic", settingsVersion:2} → classic（纠偏后重选永不再被踩）', () => {
    seedStored({ layout: 'side', navLayout: 'classic', settingsVersion: 2 });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('classic');
  });

  it('机器永不产出的特例不被踩：{layout:"side", navLayout:"rail"} 与 {layout:"side", navLayout:"workspace"} 均原值保留', () => {
    seedStored({ layout: 'side', navLayout: 'rail' });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('rail');

    window.localStorage.clear();
    seedStored({ layout: 'side', navLayout: 'workspace' });
    expect(createStorage().readStoredThemeSettings().navLayout).toBe('workspace');
  });

  it('未来代不降级：{layout:"side", navLayout:"classic", settingsVersion:3} → classic 保持、版本不被覆写', () => {
    seedStored({ layout: 'side', navLayout: 'classic', settingsVersion: 3 });
    const settings = createStorage().readStoredThemeSettings();
    expect(settings.navLayout).toBe('classic');
    expect(settings.settingsVersion).toBe(3);
  });

  it('persist 盖章 + 闭环幂等：写盘带 settingsVersion:2，纠偏一次后永久稳定 mixed', () => {
    seedStored({ layout: 'side', navLayout: 'classic' }); // 卡死态
    const storage = createStorage();

    expect(storage.readStoredThemeSettings().navLayout).toBe('mixed'); // 首读纠偏

    storage.persistThemeSettings(storage.readStoredThemeSettings());
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as { settingsVersion?: number; navLayout: string };
    expect(raw.settingsVersion).toBe(THEME_SETTINGS_STORAGE_VERSION);
    expect(raw.navLayout).toBe('mixed');

    // 已带标记：再读不再改写（幂等）
    expect(storage.readStoredThemeSettings().navLayout).toBe('mixed');
  });

  it('initialSettings 显式 navLayout 恒赢：宿主初值不被纠偏覆盖', () => {
    seedStored({ layout: 'side', navLayout: 'classic' });
    const settings = createStorage().readStoredThemeSettings({ navLayout: 'top' });
    expect(settings.navLayout).toBe('top');
  });
});

describe('createThemeSettingsStorage · uiStyle 读写（2026-10-12 theme-abstraction 设计）', () => {
  it('存量 JSON 无 uiStyle 键 → merge 缺省 classic（红线：存量存储零破坏、视觉零变化）', () => {
    seedStored({ themeMode: 'dark' });
    const settings = createStorage().readStoredThemeSettings();
    expect(settings.uiStyle).toBe('classic');
    expect(settings.themeMode).toBe('dark');
  });

  it('uiStyle 写入往返：persist airy → read airy', () => {
    const storage = createStorage();
    storage.persistThemeSettings({ ...defaults, uiStyle: 'airy' });
    expect(createStorage().readStoredThemeSettings().uiStyle).toBe('airy');
  });
});

describe('createThemeSettingsStorage · uiStyle 快照 side-key（回切恢复）', () => {
  // 接口上快照两方法可选（直链零破坏），但 kit 工厂产物恒带——用例内以非空断言直呼
  it('stash → pop 往返：整组恢复 { colorPrimary, compactAlgorithm }，pop 后键即清', () => {
    const storage = createStorage();
    storage.stashUiStyleSnapshot!({ colorPrimary: '#1677ff', compactAlgorithm: true });

    expect(JSON.parse(window.localStorage.getItem(SNAPSHOT_KEY)!)).toEqual({ colorPrimary: '#1677ff', compactAlgorithm: true });

    expect(storage.popUiStyleSnapshot!()).toEqual({ colorPrimary: '#1677ff', compactAlgorithm: true });
    expect(window.localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it('stash 已有快照不覆盖（防嵌套切换丢底）', () => {
    const storage = createStorage();
    storage.stashUiStyleSnapshot!({ colorPrimary: '#1677ff', compactAlgorithm: true });
    storage.stashUiStyleSnapshot!({ colorPrimary: '#52c41a', compactAlgorithm: false });

    expect(storage.popUiStyleSnapshot!()).toEqual({ colorPrimary: '#1677ff', compactAlgorithm: true });
  });

  it('无快照 pop 得 null（回切经典时由 provider 决定不碰 colorPrimary）', () => {
    expect(createStorage().popUiStyleSnapshot!()).toBeNull();
  });

  it('坏快照 JSON 吞错按缺失处理：pop 得 null 且键清除（防永久泄漏）', () => {
    window.localStorage.setItem(SNAPSHOT_KEY, '{oops');
    const storage = createStorage();

    expect(storage.popUiStyleSnapshot!()).toBeNull();
    expect(window.localStorage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it('快照键名随宿主 storageKey 作用域隔离（不同键名互不可见）', () => {
    const other = createThemeSettingsStorage({ storageKey: 'other-host-theme-settings', defaults });
    createStorage().stashUiStyleSnapshot!({ colorPrimary: '#1677ff', compactAlgorithm: true });

    expect(other.popUiStyleSnapshot!()).toBeNull();
    expect(createStorage().popUiStyleSnapshot!()).not.toBeNull();
  });
});

describe('createThemeSettingsStorage · v3 升级与 density 派生', () => {
  it('migrateOnUpgrade=true 时，旧版 v2 存储自动升级到新默认主题', () => {
    seedStored({
      settingsVersion: 2,
      uiStyle: 'classic',
      colorPrimary: '#1677ff',
      compactAlgorithm: true,
    });

    const modernDefaults = {
      ...createDefaultSettings('#4f46e5'),
      uiStyle: 'linear' as const,
      compactAlgorithm: false,
      density: 'comfortable' as const,
      radiusPreset: 'medium' as const,
      surfaceStyle: 'bordered' as const,
    };

    const storage = createThemeSettingsStorage({
      storageKey: STORAGE_KEY,
      defaults: modernDefaults,
      migrateOnUpgrade: true,
    });

    const loaded = storage.readStoredThemeSettings();
    expect(loaded.uiStyle).toBe('linear');
    expect(loaded.colorPrimary).toBe('#4f46e5');
    expect(loaded.density).toBe('comfortable');
  });

  it('migrateOnUpgrade 未开启时，保留 v2 存储字段并从 compactAlgorithm 派生 density', () => {
    seedStored({
      settingsVersion: 2,
      uiStyle: 'classic',
      colorPrimary: '#52c41a',
      compactAlgorithm: false,
    });

    const loaded = createStorage().readStoredThemeSettings();
    expect(loaded.colorPrimary).toBe('#52c41a');
    expect(loaded.density).toBe('comfortable');
  });
});
