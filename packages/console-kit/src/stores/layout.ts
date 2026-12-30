import { Store } from '@tanstack/store';
import { persistStore, useStore } from '@zhenbei/unilibs-tanstack-kit';
import { getInitialScreenMode, type LayoutScreenMode } from '@zhenbei/unilibs-web-utils';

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
