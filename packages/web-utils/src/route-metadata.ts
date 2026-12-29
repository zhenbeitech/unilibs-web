/**
 * 路由元数据工具函数
 *
 * @description 提供路由元数据的注册、查询、权限检查等功能
 */

import type {
  PermissionChecker,
  RoleChecker,
  RouteConfig,
  RouteMetadata,
  RouteMetadataMap,
} from './route-metadata-types.js';

// ============================================================================
// 路由元数据注册表
// ============================================================================

/**
 * 路由元数据注册表
 *
 * @description 存储所有路由的元数据
 */
const routeMetadataRegistry: RouteMetadataMap = {};

/**
 * 注册路由元数据
 *
 * @param path - 路由路径
 * @param metadata - 路由元数据
 *
 * @example
 * ```typescript
 * registerRouteMetadata('/identity/users', {
 *   title: '用户管理',
 *   description: '管理系统中的所有用户账号',
 *   access: { permissions: ['user:read'] },
 *   cache: { staleTime: 5 * 60 * 1000 },
 * });
 * ```
 */
export function registerRouteMetadata(path: string, metadata: RouteMetadata): void {
  routeMetadataRegistry[path] = metadata;
}

/**
 * 批量注册路由元数据
 *
 * @param configs - 路由配置数组
 *
 * @example
 * ```typescript
 * batchRegisterRouteMetadata([
 *   { path: '/identity/users', metadata: { title: '用户管理' } },
 *   { path: '/authz/roles', metadata: { title: '角色管理' } },
 * ]);
 * ```
 */
export function batchRegisterRouteMetadata(configs: Array<RouteConfig>): void {
  configs.forEach(({ path, metadata }) => {
    registerRouteMetadata(path, metadata);
  });
}

/**
 * 获取路由元数据
 *
 * @param path - 路由路径
 * @returns 路由元数据，如果不存在则返回 undefined
 */
export function getRouteMetadata(path: string): RouteMetadata | undefined {
  return routeMetadataRegistry[path];
}

/**
 * 获取所有路由元数据
 *
 * @returns 所有路由元数据的映射
 */
export function getAllRouteMetadata(): RouteMetadataMap {
  return { ...routeMetadataRegistry };
}

/**
 * 检查路由是否有元数据
 *
 * @param path - 路由路径
 * @returns 是否存在元数据
 */
export function hasRouteMetadata(path: string): boolean {
  return path in routeMetadataRegistry;
}

// ============================================================================
// 权限检查
// ============================================================================

function canAccessRouteMetadata(metadata?: RouteMetadata): boolean {
  if (!metadata) {
    return true;
  }

  const access = metadata.access;
  const hasPermissions = Boolean(access?.permissions?.length || metadata.permissions?.length);
  const hasRoles = Boolean(access?.roles?.length || metadata.roles?.length);
  const requiresAdmin = Boolean(access?.requirePlatformAdmin ?? metadata.requireAdmin);

  return !hasPermissions && !hasRoles && !requiresAdmin;
}

/**
 * 检查路由访问权限
 *
 * @param path - 路由路径
 * @param customPermissionChecker - 自定义权限检查器（可选）
 * @param customRoleChecker - 自定义角色检查器（兼容参数，当前不再参与判定）
 * @returns Promise<boolean> - 是否有权限访问
 *
 * @example
 * ```typescript
 * const hasAccess = await checkRouteAccess('/identity/users');
 * if (!hasAccess) {
 *   navigate('/403');
 * }
 * ```
 */
export async function checkRouteAccess(
  path: string,
  customPermissionChecker?: PermissionChecker,
  _customRoleChecker?: RoleChecker,
): Promise<boolean> {
  const metadata = getRouteMetadata(path);

  if (!metadata) {
    return true;
  }

  if (customPermissionChecker) {
    return await customPermissionChecker(metadata);
  }

  return canAccessRouteMetadata(metadata);
}

// ============================================================================
// 缓存配置获取
// ============================================================================

/**
 * 获取路由的缓存配置
 *
 * @param path - 路由路径
 * @returns 缓存配置，如果不存在则返回 undefined
 *
 * @example
 * ```typescript
 * const cacheConfig = getRouteCacheConfig('/identity/users');
 * // { staleTime: 300000, shouldReload: false }
 * ```
 */
export function getRouteCacheConfig(path: string): RouteMetadata['cache'] | undefined {
  const metadata = getRouteMetadata(path);
  return metadata?.cache;
}

/**
 * 检查路由是否需要重新加载数据
 *
 * @param path - 路由路径
 * @returns 是否需要重新加载
 */
export function shouldRouteReload(path: string): boolean {
  const cacheConfig = getRouteCacheConfig(path);
  return cacheConfig?.shouldReload ?? false;
}

export { routeMetadataRegistry };
