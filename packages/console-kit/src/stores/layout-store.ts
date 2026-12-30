import type { ConsolePreferenceStore } from '../preferences/console-preferences';
import { Store } from '@tanstack/store';
import { persistStore, useStore } from '@zhenbei/unilibs-tanstack-kit';
import { getInitialScreenMode, type LayoutScreenMode, type NavLayoutMode } from '@zhenbei/unilibs-web-utils';

/**
 * 各导航布局模式的私有状态分片（机制取自家族 console layout-store，
 * 2026-10-07 上移；宿主差异只有存储键名，经工厂注入）
 *
 * @description 每模式只读写自己的分片，折叠/停靠/隐藏互不串扰；
 * 模式选中态（activeKey/activeModuleKey）只从 URL 推导，不进 store。
 */
export interface PerModeLayoutState {
  classic: { collapse: boolean };
  mixed: { collapse: boolean };
  /** 纯顶部导航无侧栏，无分片状态 */
  top: Record<string, never>;
  rail: { docked: boolean };
  workspace: { hidden: boolean };
}

/**
 * 布局状态接口（五模式容器态；与 layout.ts 的 v1 单 collapse LayoutState
 * 是不同代际，容器态以此命名区分）
 */
export interface NavLayoutState {
  /** 非桌面整树抽屉开关（全模式共用同一交互语义，永不持久化） */
  isSidebarOpen: boolean;
  /** 当前屏幕模式（响应式检测态，永不持久化） */
  screenMode: LayoutScreenMode;
  /** 偏好设置抽屉开关（UI 态，永不持久化） */
  isSettingsOpen: boolean;
  /** 各模式私有分片（唯一持久化字段） */
  perMode: PerModeLayoutState;
}

export interface CreatePerModeLayoutStoreOptions {
  /** v1 持久化键（只存 collapse）——迁移读取后移除 */
  legacyStorageKey: string;
  /** v2 持久化键：版本进键名，partialize 只存 perMode */
  storageKey: string;
}

function readLegacyLayoutStorage(legacyStorageKey: string): { collapse?: boolean } | undefined {
  if (typeof window === 'undefined' || !window.localStorage) {
    return undefined;
  }
  try {
    const raw = window.localStorage.getItem(legacyStorageKey);
    return raw ? (JSON.parse(raw) as { collapse?: boolean }) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 创建五模式布局 Store（TanStack Store）
 *
 * @description
 * - 持久化到 localStorage（storageKey 由宿主注入，只持久化 perMode 分片）
 * - 初始化时一次性读 v1 旧键：collapse → perMode.classic.collapse
 */
export function createPerModeLayoutStore(options: CreatePerModeLayoutStoreOptions | { preferences: ConsolePreferenceStore }) {
  const preferences = 'preferences' in options ? options.preferences : undefined;
  const legacyStorage = 'legacyStorageKey' in options ? readLegacyLayoutStorage(options.legacyStorageKey) : undefined;
  const initialScreenMode = getInitialScreenMode();

  const layoutStore = new Store<NavLayoutState>({
    isSidebarOpen: initialScreenMode === 'desktop',
    screenMode: initialScreenMode,
    isSettingsOpen: false,
    perMode: preferences?.getSnapshot().layout.perMode ?? {
      classic: { collapse: legacyStorage?.collapse === true },
      mixed: { collapse: false },
      top: {},
      rail: { docked: true },
      workspace: { hidden: false },
    },
  });

  let dispose: () => void;
  if ('preferences' in options) {
    const sync = () => {
      const perMode = options.preferences.getSnapshot().layout.perMode;
      if (layoutStore.state.perMode !== perMode) layoutStore.setState(state => ({ ...state, perMode }));
    };
    dispose = options.preferences.subscribe(sync);
  } else {
    const { storageKey, legacyStorageKey } = options;
    dispose = persistStore(layoutStore, {
      key: storageKey,
      partialize: (state) => ({
        perMode: state.perMode,
      }),
    });

    // 一次性迁移落盘：persistStore 的订阅只在状态变化时写盘，若用户升级后不再切换
    // 折叠，迁移值会滞留内存——这里在旧键存在时立即写 v2 键并移除旧键。
    // v2 键已有数据时（persistStore 已恢复、优先级高于旧键），重复写入无害。
    if (legacyStorage && typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({ perMode: layoutStore.state.perMode }));
        window.localStorage.removeItem(legacyStorageKey);
      } catch {
        // 存储不可用：persistStore 已告警过，迁移静默降级
      }
    }
  }

  if (layoutStore.state.screenMode !== 'desktop' && layoutStore.state.isSidebarOpen) {
    layoutStore.setState((state) => ({
      ...state,
      isSidebarOpen: false,
    }));
  }

  /**
   * 模式 → 折叠态语义映射（NavShellProps.collapsed 的受控值）：
   * classic/mixed=侧栏折叠、rail=次级栏收起（!docked）、workspace=整体隐藏、top 恒 false。
   */
  function getNavCollapsed(state: NavLayoutState, mode: NavLayoutMode): boolean {
    switch (mode) {
      case 'classic':
        return state.perMode.classic.collapse;
      case 'mixed':
        return state.perMode.mixed.collapse;
      case 'rail':
        return !state.perMode.rail.docked;
      case 'workspace':
        return state.perMode.workspace.hidden;
      case 'top':
        return false;
    }
  }

  /**
   * React Hook：订阅布局状态
   */
  function useLayoutStore() {
    return useStore(layoutStore);
  }

  /** 订阅当前模式的折叠态（互不串扰：只随本模式分片变化） */
  function useNavCollapsed(mode: NavLayoutMode): boolean {
    return useStore(layoutStore, (state) => getNavCollapsed(state, mode));
  }

  /**
   * 切换侧边栏展开/收起（移动端）
   */
  const toggleSidebar = () => {
    layoutStore.setState((state) => ({
      ...state,
      isSidebarOpen: !state.isSidebarOpen,
    }));
  };

  /**
   * 按片写折叠态：classic/mixed=collapse、rail=!docked、workspace=hidden、top 无侧栏 no-op
   */
  const setNavCollapsed = (mode: NavLayoutMode, collapsed: boolean) => {
    if (mode === 'top') return;
    const update = (perMode: PerModeLayoutState): PerModeLayoutState => {
      switch (mode) {
        case 'classic':
        case 'mixed':
          return { ...perMode, [mode]: { collapse: collapsed } };
        case 'rail':
          return { ...perMode, rail: { docked: !collapsed } };
        case 'workspace':
          return { ...perMode, workspace: { hidden: collapsed } };
      }
    };
    if (preferences) preferences.updatePerMode(update);
    else layoutStore.setState(state => ({ ...state, perMode: update(state.perMode) }));
  };

  /** 翻转当前模式的折叠态（汉堡按钮桌面语义） */
  const toggleNavCollapsed = (mode: NavLayoutMode) => {
    setNavCollapsed(mode, !getNavCollapsed(layoutStore.state, mode));
  };

  /** rail 次级栏停靠（docked 持久化） */
  const setRailDocked = (docked: boolean) => {
    setNavCollapsed('rail', !docked);
  };

  /** workspace 侧栏整体隐藏（hidden 持久化） */
  const setWorkspaceHidden = (hidden: boolean) => {
    setNavCollapsed('workspace', hidden);
  };

  /**
   * 设置屏幕模式（由 useResponsive hook 调用）
   */
  const setScreenMode = (screenMode: LayoutScreenMode) => {
    layoutStore.setState((state) => ({
      ...state,
      screenMode,
      isSidebarOpen: screenMode !== state.screenMode && screenMode !== 'desktop' ? false : state.isSidebarOpen,
    }));
  };

  /**
   * 直接设置侧边栏展开状态
   */
  const setSidebarOpen = (open: boolean) => {
    layoutStore.setState((state) => ({
      ...state,
      isSidebarOpen: open,
    }));
  };

  /** 偏好设置抽屉开关（header trailing 与 rail 底部入口共用一个抽屉实例） */
  const setSettingsOpen = (open: boolean) => {
    layoutStore.setState((state) => ({
      ...state,
      isSettingsOpen: open,
    }));
  };

  return {
    dispose,
    layoutStore,
    getNavCollapsed,
    useLayoutStore,
    useNavCollapsed,
    toggleSidebar,
    setNavCollapsed,
    toggleNavCollapsed,
    setRailDocked,
    setWorkspaceHidden,
    setScreenMode,
    setSidebarOpen,
    setSettingsOpen,
  };
}
