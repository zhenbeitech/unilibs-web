import { UserRole } from '../contracts/index';
import type { CurrentUserResp, PermissionData } from '../contracts/index';

export function getPermissionCodes(permissions: Array<PermissionData>): Array<string> {
  return permissions.map((item) => item.key || item.menuId).filter(Boolean) as Array<string>;
}

export function hasPermissionCode(permissions: Array<PermissionData>, permission: string): boolean {
  return getPermissionCodes(permissions).includes(permission);
}

export function getRoleCodes(user: CurrentUserResp | null | undefined): Array<string> {
  const roles = user?.roles ?? [];

  if (user?.roleCode && !roles.includes(user.roleCode)) {
    return [...roles, user.roleCode];
  }

  return roles;
}

export function hasRoleCode(user: CurrentUserResp | null | undefined, role: string): boolean {
  return getRoleCodes(user).includes(role);
}

export function isPlatformAdminUser(user: CurrentUserResp | null | undefined): boolean {
  if (!user) {
    return false;
  }

  return Boolean(user.isPlatformAdmin) || user.roleCode === UserRole.PLATFORM_ADMIN || hasRoleCode(user, UserRole.PLATFORM_ADMIN) || user.tenantId === '0';
}

/**
 * 获取当前空间的 tier
 */
export function getSpaceTier(user: CurrentUserResp | null | undefined): string | undefined {
  return user?.spaceTier;
}

/**
 * 是否可以切换空间（基于 tier）
 */
export function canUserSwitchSpace(user: CurrentUserResp | null | undefined): boolean {
  const tier = user?.spaceTier;
  if (!tier) return false;
  return tier === 'system' || tier === 'tenant';
}
