import { hasPermissionCode, hasRoleCode, isPlatformAdminUser } from './selectors';
import type { AccessRequirement, AccessSnapshot, ActionAccessRequirement, MenuAccessRequirement } from './bootstrap-types';
import type { CurrentUserResp, PermissionData, RouteAccessMetadata, RouteMetadata } from '../contracts/index';

export function canAccessPermission(permissions: Array<PermissionData>, permission?: string): boolean {
  if (!permission) {
    return true;
  }

  return hasPermissionCode(permissions, permission);
}

export function canAccessPermissions(
  permissions: Array<PermissionData>,
  requiredPermissions: Array<string> = [],
  mode: 'allOf' | 'oneOf' = 'allOf',
): boolean {
  if (requiredPermissions.length === 0) {
    return true;
  }

  if (mode === 'oneOf') {
    return requiredPermissions.some((permission) => canAccessPermission(permissions, permission));
  }

  return requiredPermissions.every((permission) => canAccessPermission(permissions, permission));
}

export function canAccessRole(user: CurrentUserResp | null | undefined, role?: string): boolean {
  if (!role) {
    return true;
  }

  return hasRoleCode(user, role);
}

export function canAccessRoles(user: CurrentUserResp | null | undefined, roles: Array<string> = []): boolean {
  if (roles.length === 0) {
    return true;
  }

  return roles.some((role) => canAccessRole(user, role));
}

export function canAccessPlatformAdmin(user: CurrentUserResp | null | undefined, requirePlatformAdmin = false): boolean {
  if (!requirePlatformAdmin) {
    return true;
  }

  return isPlatformAdminUser(user);
}

export function canAccessRequirement(snapshot: AccessSnapshot, requirement?: AccessRequirement): boolean {
  if (!requirement) {
    return true;
  }

  if (!snapshot.isAuthenticated) {
    return false;
  }

  if (!canAccessPlatformAdmin(snapshot.user, requirement.requirePlatformAdmin)) {
    return false;
  }

  if (!canAccessRoles(snapshot.user, requirement.roles)) {
    return false;
  }

  return canAccessPermissions(snapshot.permissions, requirement.permissions, requirement.permissionMode);
}

export function normalizeRouteAccess(metadata?: RouteMetadata): AccessRequirement | undefined {
  if (!metadata) {
    return undefined;
  }

  const access: RouteAccessMetadata | undefined = metadata.access;

  return normalizeAccessRequirement({
    permissions: access?.permissions ?? metadata.permissions,
    roles: access?.roles ?? metadata.roles,
    requirePlatformAdmin: access?.requirePlatformAdmin ?? metadata.requireAdmin,
    permissionMode: access?.permissionMode ?? access?.mode,
  });
}

export function normalizeMenuAccess(requirement?: MenuAccessRequirement): AccessRequirement | undefined {
  if (!requirement) {
    return undefined;
  }

  return normalizeAccessRequirement({
    permissions: requirement.permission ? [requirement.permission, ...(requirement.permissions ?? [])] : requirement.permissions,
    roles: requirement.roles,
    requirePlatformAdmin: requirement.requirePlatformAdmin,
    permissionMode: requirement.permissionMode,
  });
}

export function normalizeActionAccess(requirement?: ActionAccessRequirement): AccessRequirement | undefined {
  if (!requirement) {
    return undefined;
  }

  return normalizeAccessRequirement({
    permissions: requirement.permission ? [requirement.permission, ...(requirement.permissions ?? [])] : requirement.permissions,
    roles: requirement.roles,
    requirePlatformAdmin: requirement.requirePlatformAdmin,
    permissionMode: requirement.permissionMode,
  });
}

export function normalizeAccessRequirement(requirement?: AccessRequirement): AccessRequirement | undefined {
  if (!requirement) {
    return undefined;
  }

  const normalized: AccessRequirement = {
    permissions: requirement.permissions?.length ? requirement.permissions : undefined,
    roles: requirement.roles?.length ? requirement.roles : undefined,
    requirePlatformAdmin: requirement.requirePlatformAdmin,
    permissionMode: requirement.permissionMode,
  };

  if (!normalized.permissions && !normalized.roles && !normalized.requirePlatformAdmin && !normalized.permissionMode) {
    return undefined;
  }

  return normalized;
}

export function canAccessRoute(snapshot: AccessSnapshot, metadata?: RouteMetadata): boolean {
  return canAccessRequirement(snapshot, normalizeRouteAccess(metadata));
}

export function canViewMenu(snapshot: AccessSnapshot, requirement?: MenuAccessRequirement): boolean {
  return canAccessRequirement(snapshot, normalizeMenuAccess(requirement));
}

export function canPerformAction(snapshot: AccessSnapshot, requirement?: ActionAccessRequirement): boolean {
  return canAccessRequirement(snapshot, normalizeActionAccess(requirement));
}

export function toActionAccessRequirement(permission?: string): ActionAccessRequirement | undefined {
  return permission ? normalizeActionAccess({ permissions: [permission] }) : undefined;
}
