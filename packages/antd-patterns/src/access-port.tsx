/**
 * 权限端口（端口化宿主差异）：本包不直接依赖任何宿主 runtime；
 * 宿主在应用根部用自己 runtime 的权限判定结果注册本端口，如：
 *
 *   const permission = usePermission(); // @xx/runtime/access
 *   <PermissionPortProvider port={permission}>…</PermissionPortProvider>
 *
 * 未注册时宽松放行并告警一次——PermissionAction 不适用于 fail-closed 场景，
 * 需要严格门禁的宿主务必注册端口（或继续使用 runtime 侧守卫组件）。
 */
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

/** permission-action 所需的最小权限判定面（宿主 runtime usePermission 的子集） */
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

let warned = false;

export function usePermissionPort(): PermissionPort {
  const port = useContext(PermissionPortContext);
  if (port) {
    return port;
  }
  if (!warned) {
    warned = true;
    console.warn('[antd-patterns] 未注册 PermissionPortProvider——PermissionAction 宽松放行中；宿主应用请在根部注册 runtime 权限端口');
  }
  return permissivePort;
}
