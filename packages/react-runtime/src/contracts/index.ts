/**
 * 控制台运行时契约（@zhenbei/unilibs-react-runtime · contracts）
 *
 * @description access/navigation 域的中立类型与常量。形状取自两仓 api-sdk 中
 * 已逐字一致的契约文件（`common/current-user.ts` 与 `navigation/menu.ts`）：
 * 宿主 api-sdk 的同名类型
 * 与此处结构兼容（TS 结构化类型），宿主无需改动即可把对象喂给 kit。
 *
 * 修改纪律：形状变更需先核对各宿主 api-sdk 与 runtime 的全部消费点，
 * 这里是家族契约正本。
 */

// ============================================================================
// 用户与会话
// ============================================================================

export type ConsoleTier = 'enterprise' | 'platform';

/** 当前用户快照（由宿主 stores 从本地会话或 /me 端点重塑） */
export interface CurrentUserResp {
  /** 企业/平台双租体系字段——无此概念的宿主（单租体系）不返回，可选 */
  tier?: ConsoleTier;
  enterpriseUuid?: string | null;
  staffUuid?: string | null;
  platformRole?: string | null;
  roles?: Array<string>;
  roleCode?: string;
  isPlatformAdmin?: boolean;
  /** 兼容 access 层（无租户体系的宿主恒空） */
  tenantId?: string;
  spaceId?: string;
  spaceTier?: string;
  displayName?: string;
  username?: string;
}

/** 权限点数据（key/menuId 二选一参与权限码计算；后端可能省略 key） */
export interface PermissionData {
  id: string;
  key?: string;
  type: 'menu' | 'button';
  menuName?: string;
  menuId?: string;
  buttonName?: string;
  buttonId?: string;
  title?: string;
}

/** 角色码常量（与后端 PlatformFixedRole 对齐） */
export const UserRole = {
  PLATFORM_SUPER_ADMIN: 'PLATFORM_SUPER_ADMIN',
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  PLATFORM_OPERATOR: 'PLATFORM_OPERATOR',
  ENTERPRISE_ADMIN: 'ENTERPRISE_ADMIN',
  ENTERPRISE_STAFF: 'ENTERPRISE_STAFF',
} as const;

export type UserRoleCode = (typeof UserRole)[keyof typeof UserRole];

// ============================================================================
// 菜单
// ============================================================================

export enum MenuType {
  Catalog = 0,
  Menu = 1,
  Button = 2,
  /** 页面内嵌入的子页面（不出现在导航） */
  Embedded = 3,
}

export enum MenuState {
  Enabled = 1,
  Disabled = 0,
}

/** 导航菜单节点（宿主静态配置或菜单端点返回） */
export interface Menu {
  id: string;
  /** 父级 id；顶级为 undefined 或 null（后端可能显式回 null） */
  parentId?: string | null;
  /** 显示名（中文） */
  label: string;
  /** 英文名（备用） */
  labelEn?: string;
  /** 路由路径（叶子节点必填；menu-tree 以此构建 Link） */
  router?: string;
  /** antd 图标名（menu-icons 映射） */
  icon?: string;
  /** 排序值，越小越靠前 */
  order: number;
  /**
   * 菜单类型。数值词汇随宿主后端家族而异（扁平口径: Catalog=0/Menu=1/Button=2/Embedded=3；
   * 严格口径: Directory=1/Menu=2/Button=3），枚举正本在各宿主 api-sdk。
   * kit 机制只依赖两条数值约定：1=「目录类」（menu-tree 空目录丢弃规则）、
   * 按钮类数值经 BuildMenuTreeOptions.buttonTypeValue 注入（投影排除规则）。
   */
  type: number;
  state: MenuState;
  /** 权限码 */
  rule?: string;
}

// ============================================================================
// 路由元数据
// ============================================================================

/** 访问需求（路由/菜单/动作共用） */
export interface AccessRequirement {
  permissions?: Array<string>;
  roles?: Array<string>;
  requirePlatformAdmin?: boolean;
  /** allOf 需满足全部；oneOf 满足任一 */
  permissionMode?: 'allOf' | 'oneOf';
}

/** 路由访问元数据（统一访问控制协议） */
export interface RouteAccessMetadata extends AccessRequirement {
  /** @deprecated 请改用 permissionMode */
  mode?: AccessRequirement['permissionMode'];
}

/** 路由元数据（标题/访问控制/缓存/页面配置/SEO） */
export interface RouteMetadata {
  title: string;
  description?: string;
  access?: RouteAccessMetadata;
  /** @deprecated 请改用 access.permissions */
  permissions?: Array<string>;
  /** @deprecated 请改用 access.roles */
  roles?: Array<string>;
  /** @deprecated 请改用 access.requirePlatformAdmin */
  requireAdmin?: boolean;
  cache?: {
    /** 数据保持新鲜的时间（毫秒） */
    staleTime?: number;
    /** 是否在参数变化时重新加载数据 */
    shouldReload?: boolean;
  };
  page?: {
    showInMenu?: boolean;
    icon?: string;
    order?: number;
    parent?: string;
    /** 激活的菜单项 key（详情页回挂父菜单） */
    activeMenuKey?: string;
  };
  seo?: {
    keywords?: string;
    indexable?: boolean;
  };
}

export type RouteMetadataMap = Record<string, RouteMetadata>;

export type PermissionChecker = (metadata: RouteMetadata) => Promise<boolean> | boolean;

export type RoleChecker = (roles: Array<string>) => Promise<boolean> | boolean;

export interface RouteContext {
  path: string;
  metadata: RouteMetadata;
  parent?: string;
  children?: Array<string>;
}

export interface RouteConfig {
  path: string;
  metadata: RouteMetadata;
  context?: RouteContext;
}

// ============================================================================
// 端口（React 层）
// ============================================================================

// 2026-10-12 dist 单入口收编：两端口原经子路径 exports（./contracts/session-port、
// ./contracts/menu-icons-port）暴露，子路径退役后收进本桶，根入口随之完整。
export * from './session-port';
export * from './menu-icons-port';
