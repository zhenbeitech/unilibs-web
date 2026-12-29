/**
 * 路由元数据类型定义
 *
 * 与宿主 api-sdk/route-metadata 保持同步
 */

export interface RouteAccessMetadata {
  permissions?: Array<string>;
  roles?: Array<string>;
  requirePlatformAdmin?: boolean;
  permissionMode?: 'allOf' | 'oneOf';
}

export interface RouteMetadata {
  title: string;
  description?: string;
  access?: RouteAccessMetadata;
  permissions?: Array<string>;
  roles?: Array<string>;
  requireAdmin?: boolean;
  cache?: {
    staleTime?: number;
    shouldReload?: boolean;
  };
  page?: {
    showInMenu?: boolean;
    icon?: string;
    order?: number;
    parent?: string;
    activeMenuKey?: string;
  };
}

export type RouteMetadataMap = Record<string, RouteMetadata>;
export type PermissionChecker = (metadata: RouteMetadata) => Promise<boolean> | boolean;
export type RoleChecker = (roles: Array<string>) => Promise<boolean> | boolean;
export interface RouteConfig {
  path: string;
  metadata: RouteMetadata;
}