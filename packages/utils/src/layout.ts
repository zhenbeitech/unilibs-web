import { Store } from '@tanstack/store';
import { persistStore, useStore } from './store-utils';

export type LayoutScreenMode = 'mobile' | 'tablet' | 'desktop';

/**
 * 内容区滚动模式（2026-10-08 加法式）：
 * - viewport：视口高度固定，仅内容区（.ant-layout-content）局部滚动，分页器钉在
 *   内容卡底部（kit 默认——存量宿主零变化）；
 * - page：整页滚动，壳层随内容生长、文档级滚动，分页器随流落在页面末尾
 *   （部分产品默认）。
 */
export type LayoutScrollMode = 'page' | 'viewport';

export interface LayoutState {
  isSidebarOpen: boolean;
  screenMode: LayoutScreenMode;
  collapse: boolean;
}

export interface CreateLayoutStoreOptions {
  storageKey?: string;
  storage?: Storage;
  initialState?: Partial<LayoutState>;
}

export const SIDEBAR_EXPANDED_WIDTH = 208;
export const SIDEBAR_COLLAPSED_WIDTH = 80;
export const MOBILE_MAX_WIDTH = 767;
export const TABLET_MAX_WIDTH = 991;

export function resolveScreenMode(width: number): LayoutScreenMode {
  if (width <= MOBILE_MAX_WIDTH) {
    return 'mobile';
  }

  if (width <= TABLET_MAX_WIDTH) {
    return 'tablet';
  }

  return 'desktop';
}

export function getInitialScreenMode(): LayoutScreenMode {
  if (typeof window === 'undefined') {
    return 'desktop';
  }

  return resolveScreenMode(window.innerWidth);
}

export function getInlineSidebarWidth(screenMode: LayoutScreenMode, collapse: boolean): number {
  if (screenMode === 'mobile') {
    return 0;
  }

  if (screenMode === 'tablet') {
    return SIDEBAR_COLLAPSED_WIDTH;
  }

  return collapse ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH;
}

export function isOverlaySidebarEnabled(screenMode: LayoutScreenMode): boolean {
  return screenMode !== 'desktop';
}

export function createLayoutStore(options: CreateLayoutStoreOptions = {}) {
  const layoutStore = new Store<LayoutState>({
    isSidebarOpen: true,
    screenMode: getInitialScreenMode(),
    collapse: false,
    ...options.initialState,
  });

  if (options.storageKey) {
    persistStore(layoutStore, {
      key: options.storageKey,
      storage: options.storage,
      partialize: (state) => ({
        isSidebarOpen: state.isSidebarOpen,
        collapse: state.collapse,
      }),
    });
  }

  return {
    layoutStore,
    useLayoutStore: () => useStore(layoutStore),
    toggleSidebar: () => {
      layoutStore.setState((state) => ({
        ...state,
        isSidebarOpen: !state.isSidebarOpen,
      }));
    },
    toggleCollapse: () => {
      layoutStore.setState((state) => ({
        ...state,
        collapse: !state.collapse,
      }));
    },
    setScreenMode: (screenMode: LayoutScreenMode) => {
      layoutStore.setState((state) => ({
        ...state,
        screenMode,
      }));
    },
    setCollapse: (collapse: boolean) => {
      layoutStore.setState((state) => ({
        ...state,
        collapse,
      }));
    },
    setSidebarOpen: (isSidebarOpen: boolean) => {
      layoutStore.setState((state) => ({
        ...state,
        isSidebarOpen,
      }));
    },
  };
}
