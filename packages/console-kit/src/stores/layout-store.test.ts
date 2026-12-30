// @vitest-environment jsdom
// 迁移用例需要真实 localStorage（v1 旧键读取/移除），node 环境下为 undefined
import { beforeEach, describe, expect, it } from 'vitest';
import { createPerModeLayoutStore } from './layout-store';

const LEGACY_KEY = 'test-layout-storage';
const V2_KEY = 'test-layout-storage@2';

function setWindowWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
    writable: true,
  });
}

function createStore() {
  return createPerModeLayoutStore({ legacyStorageKey: LEGACY_KEY, storageKey: V2_KEY });
}

describe('createPerModeLayoutStore responsive initialization', () => {
  beforeEach(() => {
    window.localStorage?.removeItem?.(LEGACY_KEY);
    window.localStorage?.removeItem?.(V2_KEY);
  });

  it('initializes tablet mode for 800px width on first render', () => {
    setWindowWidth(800);

    const { layoutStore } = createStore();

    expect(layoutStore.state).toMatchObject({
      screenMode: 'tablet',
    });
  });

  it('initializes mobile mode for 375px width on first render', () => {
    setWindowWidth(375);

    const { layoutStore } = createStore();

    expect(layoutStore.state).toMatchObject({
      screenMode: 'mobile',
    });
  });

  it('initializes desktop mode for 1280px width on first render', () => {
    setWindowWidth(1280);

    const { layoutStore } = createStore();

    expect(layoutStore.state).toMatchObject({
      screenMode: 'desktop',
    });
  });

  it('closes overlay sidebar when screen mode switches away from desktop', () => {
    setWindowWidth(1280);

    const { layoutStore, setScreenMode, setSidebarOpen } = createStore();

    setSidebarOpen(true);
    setScreenMode('tablet');

    expect(layoutStore.state).toMatchObject({
      isSidebarOpen: false,
      screenMode: 'tablet',
    });
  });
});

describe('createPerModeLayoutStore per-mode nav collapse', () => {
  beforeEach(() => {
    window.localStorage?.removeItem?.(LEGACY_KEY);
    window.localStorage?.removeItem?.(V2_KEY);
  });

  it('分片隔离：写 classic 折叠不影响 mixed/rail/workspace 分片', () => {
    setWindowWidth(1280);

    const { layoutStore, getNavCollapsed, setNavCollapsed } = createStore();

    setNavCollapsed('classic', true);
    expect(getNavCollapsed(layoutStore.state, 'classic')).toBe(true);
    expect(getNavCollapsed(layoutStore.state, 'mixed')).toBe(false);
    expect(getNavCollapsed(layoutStore.state, 'rail')).toBe(false); // docked=true
    expect(getNavCollapsed(layoutStore.state, 'workspace')).toBe(false);
    expect(getNavCollapsed(layoutStore.state, 'top')).toBe(false); // 无侧栏恒 false
  });

  it('rail 语义反转：collapsed=收起次级栏（!docked）', () => {
    setWindowWidth(1280);

    const { layoutStore, getNavCollapsed, setNavCollapsed } = createStore();

    setNavCollapsed('rail', true);
    expect(layoutStore.state.perMode.rail.docked).toBe(false);
    expect(getNavCollapsed(layoutStore.state, 'rail')).toBe(true);
  });

  it('v1 存量迁移：旧键 collapse → perMode.classic.collapse 并移除旧键', () => {
    setWindowWidth(1280);
    // 自装内存桩验证迁移的真实读写行为
    const backing = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => backing.get(key) ?? null,
        setItem: (key: string, value: string) => void backing.set(key, value),
        removeItem: (key: string) => void backing.delete(key),
        clear: () => void backing.clear(),
      },
    });
    window.localStorage.setItem(LEGACY_KEY, JSON.stringify({ collapse: true }));

    const { layoutStore, getNavCollapsed } = createStore();

    expect(getNavCollapsed(layoutStore.state, 'classic')).toBe(true);
    expect(window.localStorage.getItem(LEGACY_KEY)).toBeNull();
    expect(window.localStorage.getItem(V2_KEY)).not.toBeNull();
  });
});
