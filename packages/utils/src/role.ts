/**
 * 角色相关工具函数
 */

// 内联 PermissionScope（与宿主 api-sdk 保持同步）
// enum → const 对象 + 字面量联合（erasableSyntaxOnly 消费方不允许 enum）
const PermissionScope = {
  SYSTEM: 'system',
  TENANT: 'tenant',
  SPACE: 'space',
} as const;
type PermissionScope = (typeof PermissionScope)[keyof typeof PermissionScope];

type RoleLike = {
  allPermissionsScope?: string | null;
};

/**
 * scope 驱动的角色配置（权限由系统自动管理，不可手动配置）
 */
const SCOPE_ROLE_INFO: Record<string, { name: string; description: string }> = {
  [PermissionScope.SYSTEM]: {
    name: '系统管理员',
    description: '拥有所有权限，管理整个平台',
  },
  [PermissionScope.TENANT]: {
    name: '租户管理员',
    description: '拥有租户+空间权限，管理租户下所有空间',
  },
  [PermissionScope.SPACE]: {
    name: '空间管理员',
    description: '拥有空间权限，管理当前空间',
  },
};

/**
 * 检查角色是否是 scope 驱动的（权限由系统自动管理）
 *
 * @description
 * scope 不为空的角色（system_admin / tenant_admin / space_admin），
 * 权限由 allPermissionsScope 字段驱动，不需要也不允许手动配置权限。
 */
export function isScopeDrivenRole(role: RoleLike | null | undefined): boolean {
  return !!role?.allPermissionsScope;
}

/**
 * 获取 scope 驱动角色的显示名称
 */
export function getScopeRoleName(scope: string): string | null {
  return SCOPE_ROLE_INFO[scope]?.name ?? null;
}

/**
 * 获取 scope 驱动角色的描述
 */
export function getScopeRoleDescription(scope: string): string | null {
  return SCOPE_ROLE_INFO[scope]?.description ?? null;
}

// ============================================================================
// 向后兼容（基于 allPermissionsScope 判断）
// ============================================================================

/**
 * 检查是否是系统特殊角色（scope 驱动）
 * @deprecated 使用 isScopeDrivenRole 替代
 */
export function isSpecialRole(role: RoleLike | null | undefined): boolean {
  return isScopeDrivenRole(role);
}

/**
 * 获取特殊角色的显示名称
 * @deprecated 使用 getScopeRoleName 替代
 */
export function getSpecialRoleName(code: string): string | null {
  // 兼容旧 code 查找
  const codeToScope: Record<string, string> = {
    system_admin: PermissionScope.SYSTEM,
    tenant_admin: PermissionScope.TENANT,
    space_admin: PermissionScope.SPACE,
    super_system_admin: PermissionScope.SYSTEM,
    super_tenant_admin: PermissionScope.TENANT,
  };
  const scope = codeToScope[code];
  return scope ? getScopeRoleName(scope) : null;
}

/**
 * 获取特殊角色的描述
 * @deprecated 使用 getScopeRoleDescription 替代
 */
export function getSpecialRoleDescription(code: string): string | null {
  const codeToScope: Record<string, string> = {
    system_admin: PermissionScope.SYSTEM,
    tenant_admin: PermissionScope.TENANT,
    space_admin: PermissionScope.SPACE,
    super_system_admin: PermissionScope.SYSTEM,
    super_tenant_admin: PermissionScope.TENANT,
  };
  const scope = codeToScope[code];
  return scope ? getScopeRoleDescription(scope) : null;
}
