import { useMemo } from 'react';
import {
  MenuState,
  MenuType,
  UNAUTHENTICATED_SESSION,
  canViewMenu,
  normalizeMenuAccess,
  useCurrentAccess,
  useMenuIconResolver,
  useSessionPort,
  type Menu,
} from '@zhenbei/unilibs-react-runtime';

export function useUserMenu(options: { buttonTypeValue?: number } = {}) {
  const access = useCurrentAccess();
  const { menus } = useSessionPort() ?? UNAUTHENTICATED_SESSION;
  const resolveIcon = useMenuIconResolver();
  const buttonTypeValue = options.buttonTypeValue ?? MenuType.Button;

  const availableMenus = useMemo<Array<Menu>>(() => {
    if (access.isLoading || !access.isAuthenticated || menus.length === 0) return [];
    return menus.filter((menu) => {
      if (menu.state !== MenuState.Enabled || menu.type === buttonTypeValue) {
        return false;
      }
      return canViewMenu(access, normalizeMenuAccess(menu.rule ? { permissions: [menu.rule] } : undefined));
    });
  }, [access, buttonTypeValue, menus]);

  return {
    availableMenus,
    resolveIcon,
    isLoading: access.isLoading,
    isAuthenticated: access.isAuthenticated,
    isError: access.isError,
  };
}
