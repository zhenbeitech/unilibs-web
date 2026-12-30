import { getPermissionCodes, getRoleCodes, isPlatformAdminUser } from './selectors';
import type { AccessScope, AccessSnapshot } from './bootstrap-types';
import type { CurrentUserResp, PermissionData } from '../contracts/index';

export function resolveAccessScope(user: CurrentUserResp | null | undefined): AccessScope {
  return {
    tenantId: user?.tenantId,
    spaceId: user?.spaceId,
  };
}

export function buildAccessSnapshot(params: {
  user: CurrentUserResp | null | undefined;
  permissions?: Array<PermissionData>;
  isAuthenticated: boolean;
  isReady?: boolean;
}): AccessSnapshot {
  const { user, permissions = [], isAuthenticated, isReady = true } = params;

  return {
    user: user ?? null,
    permissions,
    permissionCodes: getPermissionCodes(permissions),
    roles: getRoleCodes(user),
    isAuthenticated,
    isPlatformAdmin: isPlatformAdminUser(user),
    isReady,
    scope: resolveAccessScope(user),
    spaceTier: user?.spaceTier,
  };
}
