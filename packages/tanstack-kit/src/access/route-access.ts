/**
 * 路由访问检查（route beforeLoad 用）
 *
 * @description 宿主差异经 RouteAccessPort 注入：
 * - 一类宿主：缓存未命中时从本地会话恢复（后端无 /me 聚合端点）
 * - 另一类宿主：缓存未命中时主动请求 getCurrentUser
 * kit 只保留「读缓存 → 缓存空则解析用户 → 构建快照 → 检查权限」的骨架。
 */

import { createCategoryLogger } from '@zhenbei/unilibs-react-runtime';
import { canAccessRoute } from '@zhenbei/unilibs-react-runtime';
import { buildAccessSnapshot } from '@zhenbei/unilibs-react-runtime';
import type { AccessSnapshot } from '@zhenbei/unilibs-react-runtime';
import type { CurrentUserResp, RouteMetadata } from '@zhenbei/unilibs-react-runtime';
import type { QueryClient } from '@tanstack/react-query';

const log = createCategoryLogger('[RouteAccess]');

// ============================================================================
// 端口注册（宿主启动时接线）
// ============================================================================

/** 缓存未命中时解析出的会话数据（permissions/menus 可选：/me 聚合端点一次带回，本地恢复则没有） */
export interface ResolvedSession {
  user: CurrentUserResp;
  permissions?: Array<import('@zhenbei/unilibs-react-runtime').PermissionData>;
  menus?: Array<import('@zhenbei/unilibs-react-runtime').Menu>;
}

/** 宿主差异端口：token 判定、会话缓存 key、缓存未命中时的用户解析 */
export interface RouteAccessPort {
  /** 是否持有本地 access token（无 token 直接返回未登录快照） */
  hasAccessToken(): boolean;
  /** 会话数据的 react-query 缓存 key（如 ['user-session'] / ['user-resources']） */
  userQueryKey: unknown[];
  /** 缓存未命中时解析当前会话（本地恢复或请求 /me；失败/无效返回 null） */
  resolveCurrentUser(): Promise<ResolvedSession | null> | ResolvedSession | null;
}

let _routeAccessPort: RouteAccessPort | null = null;

/** 宿主启动时注册路由访问端口 */
export function registerRouteAccessPort(port: RouteAccessPort): void {
  _routeAccessPort = port;
}

// 全局 QueryClient 单例，由应用层在启动时注入
let _globalQueryClient: QueryClient | null = null;

export function registerQueryClient(client: QueryClient): void {
  _globalQueryClient = client;
}

/**
 * 路由权限检查结果
 */
export interface RouteAccessCheckResult {
  hasAccess: boolean;
  reason?: 'unauthenticated' | 'forbidden';
  missingPermissions?: Array<string>;
  requiredPermissions?: Array<string>;
}

/**
 * 检查路由访问权限（用于 route beforeLoad）
 *
 * @description
 * 此函数设计为在 route 的 `beforeLoad` 中调用，用于页面级访问控制。
 *
 * 注意：
 * - 此函数不重复获取用户资源，假设已通过 bootstrap 完成初始化
 * - 未登录的跳转由 BootstrapGuard 处理
 * - 此函数不跳转，只返回权限检查结果
 *
 * @param metadata - 路由元数据
 * @param access - 访问快照（从 bootstrap 获取）
 *
 * @returns 权限检查结果
 *
 * @example
 * ```tsx
 * export const Route = createFileRoute('/admin/users')({
 *   beforeLoad: async () => {
 *     const access = await getBootstrapAccess();
 *     return checkRouteAccess({ permissions: ['user:read'] }, access);
 *   },
 *   component: UsersPage,
 * });
 * ```
 */
export function checkRouteAccess(metadata: RouteMetadata, access: AccessSnapshot): RouteAccessCheckResult {
  // 未登录的情况由 BootstrapGuard 处理
  if (!access.isAuthenticated) {
    return { hasAccess: false, reason: 'unauthenticated' };
  }

  const requiredPermissions = metadata.access?.permissions ?? metadata.permissions ?? [];

  // 检查权限
  const hasAccess = canAccessRoute(access, metadata);

  if (hasAccess) {
    return { hasAccess: true };
  }

  const permissionCodeSet = new Set(access.permissionCodes || []);
  const missingPermissions = requiredPermissions.filter((permission) => !permissionCodeSet.has(permission));

  if (missingPermissions.length > 0) {
    console.error('[RouteAccess] 权限检查失败:', {
      title: metadata.title,
      requiredPermissions,
      missingPermissions,
      currentPermissionCodes: access.permissionCodes,
      hasPermission: (perm: string) => access.permissionCodes?.includes(perm),
    });
    log.warn('路由权限检查失败', {
      title: metadata.title,
      requiredPermissions,
      missingPermissions,
      currentPermissionCodes: access.permissionCodes,
      roles: access.roles,
    });
  }

  return {
    hasAccess: false,
    reason: 'forbidden',
    requiredPermissions,
    missingPermissions,
  };
}

/**
 * 确保路由访问权限（兼容旧版，不抛出 redirect）
 *
 * @deprecated
 * 建议使用 checkRouteAccess，此函数保留用于兼容
 *
 * @description
 * 此函数会在内部重新获取 access snapshot，不建议使用。
 * 推荐在 bootstrap 已完成后使用 checkRouteAccess。
 *
 * @returns 权限检查结果
 */
export async function ensureRouteAccess(metadata: RouteMetadata, queryClient?: QueryClient): Promise<RouteAccessCheckResult> {
  const snapshot = await resolveCurrentAccessSnapshot(queryClient);

  return checkRouteAccess(metadata, snapshot);
}

/**
 * 获取当前访问快照（用于 route beforeLoad）
 *
 * @description
 * 在 route 的 `beforeLoad` 中获取当前的 access snapshot。
 * 优先读取 queryClient 缓存（宿主 stores 的会话 query），避免重复请求；
 * 仅在缓存为空（首次加载）时经 RouteAccessPort 解析用户。
 *
 * @param queryClient - 可选的 QueryClient 实例，用于读取缓存
 * @returns AccessSnapshot - 访问快照
 */
export async function resolveCurrentAccessSnapshot(queryClient?: QueryClient): Promise<AccessSnapshot> {
  const port = _routeAccessPort;

  function createUnauthorizedAccessSnapshot() {
    return buildAccessSnapshot({
      user: null,
      permissions: [],
      isAuthenticated: false,
    });
  }

  if (!port || !port.hasAccessToken()) {
    if (!port) {
      console.warn('[RouteAccess] RouteAccessPort 未注册，按未登录降级（启动时调用 registerRouteAccessPort）');
    }
    return createUnauthorizedAccessSnapshot();
  }

  try {
    // 优先使用传入的 queryClient，否则用全局注入的
    const client = queryClient ?? _globalQueryClient;

    // 有 queryClient 时优先读缓存，避免重复请求
    const cachedData = client?.getQueryData<{ user: CurrentUserResp | null; permissions: Array<never>; menus: Array<never> }>(port.userQueryKey);

    if (cachedData?.user) {
      return buildAccessSnapshot({
        user: cachedData.user,
        permissions: cachedData.permissions,
        isAuthenticated: true,
      });
    }

    // 缓存为空且有 token：经端口解析当前会话（本地恢复或请求 /me，宿主语义；
    // permissions 随解析带回时一并入缓存与快照——/me 聚合语义）
    log.info('用户会话缓存为空，经 RouteAccessPort 解析当前用户...');
    const resolved = await port.resolveCurrentUser();

    if (!resolved?.user) {
      console.warn('[RouteAccess] 无法解析当前用户');
      return createUnauthorizedAccessSnapshot();
    }

    const freshData = {
      user: resolved.user,
      permissions: resolved.permissions ?? ([] as Array<never>),
      menus: resolved.menus ?? ([] as Array<never>),
    };

    // 写入缓存，后续 beforeLoad 直接读缓存
    if (client) {
      client.setQueryData(port.userQueryKey, freshData);
    }

    return buildAccessSnapshot({
      user: freshData.user,
      permissions: freshData.permissions,
      isAuthenticated: true,
    });
  } catch (error) {
    console.error('[RouteAccess] 获取用户会话缓存失败:', error);
    return createUnauthorizedAccessSnapshot();
  }
}
