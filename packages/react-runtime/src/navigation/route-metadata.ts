/**
 * 路由元数据工具函数（机制层）
 *
 * @description 注册表的注册/查询/权限检查/标题/面包屑/缓存配置。
 * 产品路由目录（initializeRouteMetadata 的具体注册数据）归宿主 runtime——
 * 这里只提供机制。appName/homeTitle 由调用方注入，kit 不内置品牌。
 */

import {
  batchGeneratePageTitles as batchGenerateSharedPageTitles,
  createMetadataRegistry,
  generateBreadcrumbs as generateSharedBreadcrumbs,
  generatePageTitle as generateSharedPageTitle,
} from '@zhenbei/unilibs-web-utils';
import { buildAccessSnapshot } from '../access/bootstrap';
import { canAccessRoute } from '../access/policies';
import type { RouteConfig, RouteMetadata, RouteMetadataMap } from '../contracts/index';
import type { PermissionChecker, RoleChecker } from './route-metadata-types';

// ============================================================================
// 路由元数据注册表
// ============================================================================

/**
 * 路由元数据注册表
 *
 * @description 存储所有路由的元数据（模块级单例，每个应用一份）
 */
const routeMetadataRegistry = createMetadataRegistry<RouteMetadata>();

/**
 * 注册路由元数据
 *
 * @example
 * ```typescript
 * registerRouteMetadata('/management/users', {
 *   title: '用户管理',
 *   description: '管理租户内的用户账号',
 *   access: { permissions: ['tenant:user:list'] },
 *   cache: { staleTime: 5 * 60 * 1000 },
 * });
 * ```
 */
export function registerRouteMetadata(path: string, metadata: RouteMetadata): void {
  routeMetadataRegistry.register(path, metadata);
}

/**
 * 批量注册路由元数据
 *
 * @example
 * ```typescript
 * batchRegisterRouteMetadata([
 *   { path: '/management/users', metadata: { title: '用户管理' } },
 *   { path: '/management/roles', metadata: { title: '角色管理' } },
 * ]);
 * ```
 */
export function batchRegisterRouteMetadata(configs: Array<RouteConfig>): void {
  routeMetadataRegistry.batchRegister(configs);
}

/**
 * 获取路由元数据
 *
 * @param path - 路由路径
 * @returns 路由元数据，如果不存在则返回 undefined
 */
export function getRouteMetadata(path: string): RouteMetadata | undefined {
  return routeMetadataRegistry.get(path);
}

/**
 * 获取所有路由元数据
 *
 * @returns 所有路由元数据的映射
 */
export function getAllRouteMetadata(): RouteMetadataMap {
  return routeMetadataRegistry.getAll();
}

/**
 * 检查路由是否有元数据
 *
 * @param path - 路由路径
 * @returns 是否存在元数据
 */
export function hasRouteMetadata(path: string): boolean {
  return routeMetadataRegistry.has(path);
}

/** 清空注册表（宿主 initializeRouteMetadata 重建前调用） */
export function clearRouteMetadata(): void {
  routeMetadataRegistry.clear();
}

// ============================================================================
// 权限检查
// ============================================================================

function createAnonymousAccessSnapshot() {
  return buildAccessSnapshot({
    user: null,
    permissions: [],
    isAuthenticated: false,
  });
}

/**
 * 检查路由访问权限
 *
 * @description 按路径查元数据并做匿名快照检查；未注册元数据的路径默认放行，
 * 需要已登录会话判定的场景请使用 access/route-access 的 checkRouteAccess。
 *
 * @example
 * ```typescript
 * const hasAccess = await checkRouteAccessByPath('/management/users');
 * if (!hasAccess) {
 *   navigate('/403');
 * }
 * ```
 */
export async function checkRouteAccessByPath(path: string, customPermissionChecker?: PermissionChecker, _customRoleChecker?: RoleChecker): Promise<boolean> {
  const metadata = getRouteMetadata(path);

  if (!metadata) {
    return true;
  }

  if (customPermissionChecker) {
    return await customPermissionChecker(metadata);
  }

  return canAccessRoute(createAnonymousAccessSnapshot(), metadata);
}

// ============================================================================
// 页面标题生成
// ============================================================================

/**
 * 生成页面标题（appName 由宿主注入，kit 不内置品牌）
 *
 * @example
 * ```typescript
 * const title = generatePageTitle('/management/users', '示例 Console');
 * // "用户管理 - 示例 Console"
 * ```
 */
export function generatePageTitle(path: string, appName: string = ''): string {
  return generateSharedPageTitle(path, getRouteMetadata, appName);
}

/**
 * 批量生成页面标题
 */
export function batchGeneratePageTitles(paths: Array<string>, appName: string = ''): Record<string, string> {
  return batchGenerateSharedPageTitles(paths, getRouteMetadata, appName);
}

// ============================================================================
// 面包屑导航生成
// ============================================================================

/**
 * 生成面包屑导航（homeTitle 首节点文案，默认「首页」）
 *
 * @example
 * ```typescript
 * const breadcrumbs = generateBreadcrumbs('/management/users');
 * // [
 * //   { title: '首页', path: '/' },
 * //   { title: 'management', path: '/management' },
 * //   { title: '用户管理', path: '/management/users' },
 * // ]
 * ```
 */
export function generateBreadcrumbs(path: string, homeTitle: string = '首页'): Array<{ title: string; path: string }> {
  return generateSharedBreadcrumbs(path, getRouteMetadata, homeTitle);
}

// ============================================================================
// 缓存配置获取
// ============================================================================

/**
 * 获取路由的缓存配置
 *
 * @example
 * ```typescript
 * const cacheConfig = getRouteCacheConfig('/management/users');
 * // { staleTime: 300000, shouldReload: false }
 * ```
 */
export function getRouteCacheConfig(path: string): RouteMetadata['cache'] | undefined {
  const metadata = getRouteMetadata(path);
  return metadata?.cache;
}

/**
 * 检查路由是否需要重新加载数据
 */
export function shouldRouteReload(path: string): boolean {
  const cacheConfig = getRouteCacheConfig(path);
  return cacheConfig?.shouldReload ?? false;
}

// ============================================================================
// 导出
// ============================================================================

export { routeMetadataRegistry };
