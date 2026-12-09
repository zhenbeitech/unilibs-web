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
} from './route-metadata-types';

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
// 页面标题生成
// ============================================================================

/**
 * 生成页面标题
 *
 * @param path - 路由路径
 * @param appName - 应用名称（可选，缺省不带应用名后缀）
 * @returns 页面标题
 *
 * @example
 * ```typescript
 * const title = generatePageTitle('/identity/users');
 * // "用户管理 - 示例 Console"
 *
 * const title = generatePageTitle('/identity/users', '我的应用');
 * // "用户管理 - 我的应用"
 * ```
 */
export function generatePageTitle(path: string, appName: string = ''): string {
  const metadata = getRouteMetadata(path);

  if (metadata && metadata.title) {
    return `${metadata.title} - ${appName}`;
  }

  return appName;
}

/**
 * 批量生成页面标题
 *
 * @param paths - 路由路径数组
 * @param appName - 应用名称（可选）
 * @returns 路由路径到页面标题的映射
 *
 * @example
 * ```typescript
 * const titles = batchGeneratePageTitles(['/identity/users', '/authz/roles']);
 * // {
 * //   '/identity/users': '用户管理 - 示例 Console',
 * //   '/authz/roles': '角色管理 - 示例 Console',
 * // }
 * ```
 */
export function batchGeneratePageTitles(paths: Array<string>, appName?: string): Record<string, string> {
  const titles: Record<string, string> = {};

  paths.forEach((path) => {
    titles[path] = generatePageTitle(path, appName);
  });

  return titles;
}

// ============================================================================
// 面包屑导航生成
// ============================================================================

/**
 * 生成面包屑导航
 *
 * @param path - 路由路径
 * @returns 面包屑导航数组
 *
 * @example
 * ```typescript
 * const breadcrumbs = generateBreadcrumbs('/identity/users');
 * // [
 * //   { title: '首页', path: '/' },
 * //   { title: '身份管理', path: '/identity' },
 * //   { title: '用户管理', path: '/identity/users' },
 * // ]
 * ```
 */
export function generateBreadcrumbs(path: string): Array<{ title: string; path: string }> {
  const breadcrumbs: Array<{ title: string; path: string }> = [];
  const segments = path.split('/').filter(Boolean);

  breadcrumbs.push({ title: '首页', path: '/' });

  let currentPath = '';
  segments.forEach((segment) => {
    currentPath += `/${segment}`;

    const metadata = getRouteMetadata(currentPath);
    const title = metadata?.title || segment;

    breadcrumbs.push({
      title,
      path: currentPath,
    });
  });

  return breadcrumbs;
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

// ============================================================================
// 路由元数据初始化
// ============================================================================

/**
 * 初始化路由元数据
 *
 * @description 注册应用中所有路由的元数据
 */
export function initializeRouteMetadata(): void {
  // ============================================================================
  // 公开页面
  // ============================================================================
  registerRouteMetadata('/', {
    title: '首页',
    description: '控制台首页',
  });

  registerRouteMetadata('/login', {
    title: '登录',
    description: '用户登录页面',
  });

  // ============================================================================
  // 身份管理
  // ============================================================================
  registerRouteMetadata('/identity/users', {
    title: '用户管理',
    description: '管理系统中的所有用户账号',
    access: {
      permissions: ['tenant:user:list'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'UserOutlined', order: 1 },
  });

  // 用户详情页：高亮父级菜单
  registerRouteMetadata('/identity/users/$userId', {
    title: '用户详情',
    description: '查看和编辑用户信息',
    access: {
      permissions: ['tenant:user:list'],
    },
    page: {
      activeMenuKey: '/identity/users',
    },
  });

  registerRouteMetadata('/identity/organizations', {
    title: '组织管理',
    description: '管理组织架构树',
    access: {
      permissions: ['tenant:organization:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'ApartmentOutlined', order: 2 },
  });

  registerRouteMetadata('/identity/groups', {
    title: '用户组管理',
    description: '管理用户组及其成员',
    access: {
      permissions: ['tenant:user:list'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'TeamOutlined', order: 3 },
  });

  registerRouteMetadata('/identity/spaces', {
    title: '空间管理',
    description: '管理工作空间',
    access: {
      permissions: ['tenant:spaces:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'AppstoreOutlined', order: 4 },
  });

  registerRouteMetadata('/identity/identity-sources', {
    title: '身份源管理',
    description: '管理外部身份源',
    access: {
      permissions: ['tenant:identity_source:list'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'LoginOutlined', order: 5 },
  });

  // ============================================================================
  // 应用管理
  // ============================================================================
  registerRouteMetadata('/application/apps', {
    title: '应用管理',
    description: '管理 OAuth2 应用和客户端',
    access: {
      permissions: ['tenant:application:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'AppstoreOutlined', order: 6 },
  });

  // 应用详情页：高亮父级菜单
  registerRouteMetadata('/application/apps/$appId', {
    title: '应用详情',
    description: '查看和编辑应用信息',
    access: {
      permissions: ['tenant:application:view'],
    },
    page: {
      activeMenuKey: '/application/apps',
    },
  });

  registerRouteMetadata('/application/groups', {
    title: '应用分组管理',
    description: '管理应用分组',
    access: {
      permissions: ['tenant:application:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'FolderOutlined', order: 7 },
  });

  // ============================================================================
  // 系统管理
  // ============================================================================
  registerRouteMetadata('/system/menus', {
    title: '菜单管理',
    description: '管理系统菜单和权限配置',
    access: {
      permissions: ['system:menu:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'MenuOutlined', order: 8 },
  });

  registerRouteMetadata('/system/scheduled-tasks', {
    title: '定时任务管理',
    description: '管理系统定时任务',
    access: {
      permissions: ['tenant:scheduler:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'ClockCircleOutlined', order: 9 },
  });

  registerRouteMetadata('/system/scheduler', {
    title: '任务调度管理',
    description: '管理任务调度器和执行计划',
    access: {
      permissions: ['tenant:scheduler:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'ScheduleOutlined', order: 10 },
  });

  // ============================================================================
  // 租户管理
  // ============================================================================
  registerRouteMetadata('/system/tenant/tenants', {
    title: '租户管理',
    description: '管理系统租户',
    access: {
      permissions: ['system:tenant:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'BankOutlined', order: 11 },
  });

  registerRouteMetadata('/system/tenant/tenants/$tenantId', {
    title: '租户详情',
    description: '查看和编辑租户信息',
    access: {
      permissions: ['system:tenant:view'],
    },
    page: {
      activeMenuKey: '/system/tenant/tenants',
    },
  });

  registerRouteMetadata('/system/tenant/spaces', {
    title: '空间管理',
    description: '管理租户下的空间',
    access: {
      permissions: ['system:space:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: {
      activeMenuKey: '/system/tenant/spaces',
    },
  });

  registerRouteMetadata('/system/tenant/spaces/$spaceId', {
    title: '空间详情',
    description: '查看和编辑空间信息',
    access: {
      permissions: ['system:space:view'],
    },
    page: {
      activeMenuKey: '/system/tenant/spaces',
    },
  });

  // ============================================================================
  // 安全设置
  // ============================================================================
  registerRouteMetadata('/security/settings', {
    title: '安全设置',
    description: '管理系统安全策略',
    access: {
      permissions: ['tenant:settings:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'SecurityScanOutlined', order: 12 },
  });

  registerRouteMetadata('/security/permissions', {
    title: '数据权限管理',
    description: '管理数据权限规则',
    access: {
      permissions: ['tenant:permission:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: {
      activeMenuKey: '/security/settings',
    },
  });

  registerRouteMetadata('/security/data-permissions', {
    title: '字段权限管理',
    description: '管理字段级权限',
    access: {
      permissions: ['tenant:permission:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: {
      activeMenuKey: '/security/settings',
    },
  });

  registerRouteMetadata('/security/field-permissions', {
    title: '字段权限配置',
    description: '配置字段级权限规则',
    access: {
      permissions: ['tenant:permission:view'],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
    page: {
      activeMenuKey: '/security/settings',
    },
  });

  // ============================================================================
  // 个人中心
  // ============================================================================
  registerRouteMetadata('/profile', {
    title: '个人资料',
    description: '查看和编辑个人信息',
    access: {
      permissions: [],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
  });

  registerRouteMetadata('/account/identity-sources', {
    title: '身份源绑定',
    description: '管理绑定的外部身份源',
    access: {
      permissions: [],
    },
    cache: { staleTime: 5 * 60 * 1000, shouldReload: false },
  });

  // ============================================================================
  // 授权管理
  // ============================================================================
  registerRouteMetadata('/authz/roles', {
    title: '角色管理',
    description: '管理系统角色和权限',
    access: {
      permissions: ['tenant:role:view'],
    },
    cache: { staleTime: 10 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'TeamOutlined', order: 13 },
  });

  registerRouteMetadata('/authz/permissions', {
    title: '权限管理',
    description: '管理系统权限',
    access: {
      permissions: ['tenant:permission:view'],
    },
    cache: { staleTime: 15 * 60 * 1000, shouldReload: false },
    page: { showInMenu: true, icon: 'SafetyOutlined', order: 14 },
  });
}

// ============================================================================
// 导出
// ============================================================================

export {
  routeMetadataRegistry,
};
