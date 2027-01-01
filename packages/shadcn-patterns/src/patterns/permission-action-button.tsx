import { createContext, useContext, type ReactNode } from 'react';
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, type ButtonProps } from '@zhenbei/unilibs-shadcn-ui';

export interface PermissionPort {
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  isPlatformAdmin: () => boolean;
}

const permissivePort: PermissionPort = {
  hasPermission: () => true,
  hasRole: () => true,
  isPlatformAdmin: () => true,
};

const PermissionPortContext = createContext<PermissionPort | undefined>(undefined);

export function PermissionPortProvider({ port, children }: { port: PermissionPort; children: ReactNode }) {
  return <PermissionPortContext.Provider value={port}>{children}</PermissionPortContext.Provider>;
}

export function usePermissionPort(): PermissionPort {
  return useContext(PermissionPortContext) ?? permissivePort;
}

export interface PermissionActionButtonProps extends ButtonProps {
  permission?: string;
  role?: string;
  requirePlatformAdmin?: boolean;
  mode?: 'hide' | 'disable';
  deniedTooltip?: string;
}

export function PermissionActionButton({
  permission,
  role,
  requirePlatformAdmin = false,
  mode = 'hide',
  deniedTooltip = '当前账号无权执行此操作',
  disabled,
  children,
  ...buttonProps
}: PermissionActionButtonProps) {
  const port = usePermissionPort();
  const allowed =
    (!permission || port.hasPermission(permission)) &&
    (!role || port.hasRole(role)) &&
    (!requirePlatformAdmin || port.isPlatformAdmin());

  if (!allowed && mode === 'hide') {
    return null;
  }

  if (!allowed && mode === 'disable') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<span className='inline-flex' />}>
            <Button {...buttonProps} disabled>
              {children}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{deniedTooltip}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Button {...buttonProps} disabled={disabled}>
      {children}
    </Button>
  );
}
