import { describe, expect, it } from 'vitest';

import {
  DEFAULT_THEME_SETTINGS_STORAGE_KEY,
  MODERN_COLOR_PRESETS,
  THEME_SETTINGS_STORAGE_VERSION,
  defaultSettings,
  legacyLayoutToNavLayout,
  legacyLayoutToNavLayoutV1,
  persistThemeSettings,
  readStoredThemeSettings,
  type BuiltinThemePackId,
} from './preferences';
import { DEFAULT_SIDEBAR_BEHAVIOR, type SidebarBehavior } from './layout';

/** node 环境无 localStorage，用内存版 Storage 桩验证读写闭环 */
function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('preferences', () => {
  it('无 storage 时回落默认值，initialSettings 覆盖生效', () => {
    const settings = readStoredThemeSettings({ initialSettings: { colorPrimary: '#5a78f0' } });
    expect(settings).toEqual({ ...defaultSettings, colorPrimary: '#5a78f0' });
  });

  it('persist → read 读写闭环（注入 storage 与自定义 key）', () => {
    const storage = createMemoryStorage();
    persistThemeSettings({ ...defaultSettings, themeMode: 'dark' }, { storage, storageKey: 'k' });
    const settings = readStoredThemeSettings({ storage, storageKey: 'k' });
    expect(settings.themeMode).toBe('dark');
    expect(storage.getItem('k')).toContain('"themeMode":"dark"');
  });

  it('坏 JSON 容错回落默认值', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', '{oops');
    const settings = readStoredThemeSettings({ storage, storageKey: 'k' });
    expect(settings).toEqual(defaultSettings);
  });

  it('默认 storageKey 常量稳定', () => {
    expect(DEFAULT_THEME_SETTINGS_STORAGE_KEY).toBe('theme-settings');
  });

  it('navLayout 加法式：镜像默认值 classic（kit 权威源同步，2026-09-24 设计 F1）', () => {
    expect(defaultSettings.navLayout).toBe('classic');
    expect(defaultSettings.layout).toBe('side'); // 存量字段标弃用保留
  });

  it('legacyLayoutToNavLayout：side→mixed / mix→mixed / top→top，未知值回落 mixed（2026-09-25 二次修订）', () => {
    expect(legacyLayoutToNavLayout('side')).toBe('mixed');
    expect(legacyLayoutToNavLayout('mix')).toBe('mixed');
    expect(legacyLayoutToNavLayout('top')).toBe('top');
    expect(legacyLayoutToNavLayout('whatever')).toBe('mixed');
    expect(legacyLayoutToNavLayout(undefined)).toBe('mixed');
  });

  it('读路径迁移：旧 layout 偏好推导 navLayout，显式 navLayout 恒优先', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', JSON.stringify({ layout: 'mix' }));
    expect(readStoredThemeSettings({ storage, storageKey: 'k' }).navLayout).toBe('mixed');

    storage.setItem('k', JSON.stringify({ layout: 'mix', navLayout: 'top' }));
    expect(readStoredThemeSettings({ storage, storageKey: 'k' }).navLayout).toBe('top');
  });
});

describe('preferences · 一次性纠偏（settingsVersion，与 kit 读路径同语义）', () => {
  it('卡死用例：窗口期机器写回 {layout:"side", navLayout:"classic"}（无版本标记）→ mixed', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', JSON.stringify({ layout: 'side', navLayout: 'classic' }));
    const settings = readStoredThemeSettings({ storage, storageKey: 'k' });
    expect(settings.navLayout).toBe('mixed');
    expect(settings.layout).toBe('side'); // 旧键永不删除（加法式契约）
  });

  it('版本化主动选择保留：{layout:"side", navLayout:"classic", settingsVersion:2} → classic', () => {
    const storage = createMemoryStorage();
    storage.setItem('k', JSON.stringify({ layout: 'side', navLayout: 'classic', settingsVersion: 2 }));
    expect(readStoredThemeSettings({ storage, storageKey: 'k' }).navLayout).toBe('classic');
  });

  it('legacyLayoutToNavLayoutV1 四分支：窗口期原文映射（top→top / mix→mixed / side→classic / 未知→classic）', () => {
    expect(legacyLayoutToNavLayoutV1('top')).toBe('top');
    expect(legacyLayoutToNavLayoutV1('mix')).toBe('mixed');
    expect(legacyLayoutToNavLayoutV1('side')).toBe('classic');
    expect(legacyLayoutToNavLayoutV1('whatever')).toBe('classic');
  });

  it('persist 盖章：写盘原文含 settingsVersion:4（当前代标记）', () => {
    const storage = createMemoryStorage();
    persistThemeSettings({ ...defaultSettings }, { storage, storageKey: 'k' });
    const raw = JSON.parse(storage.getItem('k')!) as { settingsVersion?: number };
    expect(raw.settingsVersion).toBe(THEME_SETTINGS_STORAGE_VERSION);
    expect(THEME_SETTINGS_STORAGE_VERSION).toBe(4);
  });
});

describe('supabase theme & sidebar behavior contracts', () => {
  it('supports supabase builtin theme pack id and emerald color preset first', () => {
    const id: BuiltinThemePackId = 'supabase';
    expect(id).toBe('supabase');
    expect(MODERN_COLOR_PRESETS[0]).toEqual({ key: 'Supabase 翠绿', color: '#3ecf8e' });
  });

  it('exports 3-state SidebarBehavior contract defaulting to expanded', () => {
    const modes: ReadonlyArray<SidebarBehavior> = ['expanded', 'collapsed', 'expandable'];
    expect(modes).toHaveLength(3);
    expect(DEFAULT_SIDEBAR_BEHAVIOR).toBe('expanded');
  });
});
