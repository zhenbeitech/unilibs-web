import type { AccessRequirement, CurrentUserResp, PermissionData } from '../contracts/index';

export interface AccessScope {
  tenantId?: string;
  spaceId?: string;
}

export interface AccessSnapshot {
  user: CurrentUserResp | null;
  permissions: Array<PermissionData>;
  permissionCodes: Array<string>;
  roles: Array<string>;
  isAuthenticated: boolean;
  isPlatformAdmin: boolean;
  isReady: boolean;
  scope: AccessScope;
  /** 当前空间 tier */
  spaceTier?: string;
}

// 与 contracts 的 AccessRequirement 同名同形，2026-10-12 归一：类型权威源在
// contracts，此处转发保持本模块导出面不变（根入口扁平 export * 不歧义的前提）。
export type { AccessRequirement };

export interface MenuAccessRequirement extends AccessRequirement {
  permission?: string;
}

export interface ActionAccessRequirement extends AccessRequirement {
  permission?: string;
}
