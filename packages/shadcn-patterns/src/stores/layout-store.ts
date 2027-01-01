import { Store } from '@tanstack/store';
import { useStore } from '@zhenbei/unilibs-tanstack-kit';
import { getInitialScreenMode, type LayoutScreenMode } from '@zhenbei/unilibs-web-utils';

export interface ShadcnLayoutState {
  isSidebarOpen: boolean;
  screenMode: LayoutScreenMode;
  isSettingsOpen: boolean;
  secondaryCollapsed: boolean;
}

export function createShadcnLayoutStore() {
  const initialScreenMode = getInitialScreenMode();
  const layoutStore = new Store<ShadcnLayoutState>({
    isSidebarOpen: initialScreenMode === 'desktop',
    screenMode: initialScreenMode,
    isSettingsOpen: false,
    secondaryCollapsed: false,
  });

  function useLayoutStore() {
    return useStore(layoutStore);
  }

  const setScreenMode = (screenMode: LayoutScreenMode) => {
    layoutStore.setState((state) => ({
      ...state,
      screenMode,
      isSidebarOpen: screenMode !== state.screenMode && screenMode !== 'desktop' ? false : state.isSidebarOpen,
    }));
  };

  const setSidebarOpen = (open: boolean) => {
    layoutStore.setState((state) => ({ ...state, isSidebarOpen: open }));
  };

  const toggleSidebar = () => {
    layoutStore.setState((state) => ({ ...state, isSidebarOpen: !state.isSidebarOpen }));
  };

  const setSettingsOpen = (open: boolean) => {
    layoutStore.setState((state) => ({ ...state, isSettingsOpen: open }));
  };

  const setSecondaryCollapsed = (collapsed: boolean) => {
    layoutStore.setState((state) => ({ ...state, secondaryCollapsed: collapsed }));
  };

  return {
    layoutStore,
    useLayoutStore,
    setScreenMode,
    setSidebarOpen,
    toggleSidebar,
    setSettingsOpen,
    setSecondaryCollapsed,
  };
}
