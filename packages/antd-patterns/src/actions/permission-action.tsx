/**
 * PermissionAction 组件
 *
 * @description 统一按钮/菜单项权限控制组件，支持基于 permission/role/requirePlatformAdmin 的权限判断
 */

import { Button } from 'antd';
import { forwardRef, useMemo } from 'react';
import { usePermissionPort } from '../access-port';
import type { MenuProps } from 'antd';
import type { ReactNode } from 'react';

// ============================================================================

/**
 * PermissionAction 基础属性
 */
export interface PermissionActionProps {
  /**
   * 权限码
   */
  permission?: string;

  /**
   * 角色码
   */
  role?: string;

  /**
   * 是否需要平台管理员权限
   */
  requirePlatformAdmin?: boolean;

  /**
   * 无权限时的行为
   * - 'hidden': 隐藏（默认）
   * - 'disabled': 禁用
   * - 'tooltip': 显示 tooltip 提示
   */
  fallbackMode?: 'hidden' | 'disabled' | 'tooltip';

  /**
   * 自定义无权限时的内容
   */
  fallback?: ReactNode;

  /**
   * 无权限时的提示文本（fallbackMode 为 'tooltip' 时使用）
   */
  tooltip?: string;

  /**
   * 子元素
   */
  children: ReactNode;

  /**
   * 是否有权限时的回调（用于额外的权限判断）
   */
  hasAccessCallback?: (hasAccess: boolean) => void;
}

// ============================================================================

/**
 * PermissionAction.Button - 带权限控制的 Button
 *
 * @example
 * ```tsx
 * // 基础用法
 * <PermissionAction.Button
 *   permission="user:create"
 *   type="primary"
 *   onClick={() => createUser()}
 * >
 *   新建用户
 * </PermissionAction.Button>
 *
 * // 禁用模式
 * <PermissionAction.Button
 *   permission="user:delete"
 *   fallbackMode="disabled"
 *   danger
 *   onClick={() => deleteUser()}
 * >
 *   删除用户
 * </PermissionAction.Button>
 *
 * // 自定义 tooltip
 * <PermissionAction.Button
 *   permission="user:export"
 *   fallbackMode="tooltip"
 *   tooltip="您没有导出权限"
 *   onClick={() => exportUsers()}
 * >
 *   导出用户
 * </PermissionAction.Button>
 * ```
 */
export const PermissionActionButton = forwardRef<HTMLButtonElement, PermissionActionProps & Omit<React.ComponentProps<typeof Button>, 'ref'>>(
  (
    {
      permission,
      role,
      requirePlatformAdmin = false,
      fallbackMode = 'hidden',
      fallback,
      tooltip = '您没有权限执行此操作',
      children,
      hasAccessCallback,
      ...buttonProps
    },
    ref,
  ) => {
    const { hasPermission, hasRole, isPlatformAdmin } = usePermissionPort();

    const hasAccess = useMemo(() => {
      if (requirePlatformAdmin) {
        return isPlatformAdmin();
      }
      if (role) {
        return hasRole(role);
      }
      if (permission) {
        return hasPermission(permission);
      }
      return true;
    }, [permission, role, requirePlatformAdmin, hasPermission, hasRole, isPlatformAdmin]);

    // 触发回调
    useMemo(() => {
      hasAccessCallback?.(hasAccess);
    }, [hasAccess, hasAccessCallback]);

    // Hidden 模式
    if (fallbackMode === 'hidden' && !hasAccess) {
      return <>{fallback}</> || null;
    }

    // Disabled 模式
    if (fallbackMode === 'disabled' && !hasAccess) {
      return (
        <Button {...buttonProps} disabled ref={ref} title={tooltip}>
          {children}
        </Button>
      );
    }

    // Tooltip 模式（使用 title 属性）
    if (fallbackMode === 'tooltip' && !hasAccess) {
      return (
        <Button {...buttonProps} disabled ref={ref} title={tooltip}>
          {children}
        </Button>
      );
    }

    // 有权限
    return (
      <Button {...buttonProps} ref={ref}>
        {children}
      </Button>
    );
  },
);

PermissionActionButton.displayName = 'PermissionActionButton';

// ============================================================================
// PermissionAction.Item - 带权限控制的菜单项
// ============================================================================

/**
 * PermissionAction.Item 属性
 */
export interface PermissionActionItemProps extends PermissionActionProps {
  /**
   * 菜单项 key
   */
  key: string;

  /**
   * 菜单项标签
   */
  label: ReactNode;

  /**
   * 图标
   */
  icon?: ReactNode;

  /**
   * 是否禁用
   */
  disabled?: boolean;

  /**
   * 点击事件
   */
  onItemClick?: () => void;

  /**
   * 危险操作
   */
  danger?: boolean;
}

/**
 * PermissionAction.Item - 带权限控制的菜单项
 *
 * @example
 * ```tsx
 * const menuItems: MenuProps['items'] = [
 *   {
 *     key: 'edit',
 *     label: (
 *       <PermissionAction.Item
 *         permission="user:edit"
 *         label="编辑用户"
 *         onItemClick={() => editUser()}
 *       />
 *     ),
 *   },
 *   {
 *     key: 'delete',
 *     label: (
 *       <PermissionAction.Item
 *         permission="user:delete"
 *         label="删除用户"
 *         danger
 *         onItemClick={() => deleteUser()}
 *       />
 *     ),
 *   },
 * ];
 * ```
 */
export function PermissionActionItem({
  permission,
  role,
  requirePlatformAdmin = false,
  fallbackMode = 'hidden',
  fallback,
  tooltip = '您没有权限执行此操作',
  key,
  label,
  disabled: disabledProp,
  onItemClick,
}: PermissionActionItemProps) {
  const { hasPermission, hasRole, isPlatformAdmin } = usePermissionPort();

  const hasAccess = useMemo(() => {
    if (requirePlatformAdmin) {
      return isPlatformAdmin();
    }
    if (role) {
      return hasRole(role);
    }
    if (permission) {
      return hasPermission(permission);
    }
    return true;
  }, [permission, role, requirePlatformAdmin, hasPermission, hasRole, isPlatformAdmin]);

  // Hidden 模式
  if (fallbackMode === 'hidden' && !hasAccess) {
    return <>{fallback}</> || null;
  }

  // Disabled/Tooltip 模式
  const isDisabled = !hasAccess || disabledProp;

  return (
    <span
      key={key}
      onClick={isDisabled ? undefined : onItemClick}
      style={{
        display: 'block',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.5 : 1,
      }}
      title={isDisabled ? tooltip : undefined}
    >
      {label}
    </span>
  );
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 使用 PermissionAction 过滤菜单项
 *
 * @example
 * ```tsx
 * const menuItems: MenuProps['items'] = [
 *   { key: 'view', label: '查看', permission: 'user:view' },
 *   { key: 'edit', label: '编辑', permission: 'user:edit' },
 *   { key: 'delete', label: '删除', permission: 'user:delete' },
 * ];
 *
 * const filteredItems = usePermissionMenuItems(menuItems);
 * ```
 */
export interface PermissionMenuItem {
  key: string;
  label?: ReactNode;
  permission?: string;
  role?: string;
  requirePlatformAdmin?: boolean;
  [key: string]: any;
}

export function filterPermissionMenuItems(items: Array<PermissionMenuItem>): MenuProps['items'] {
  const { hasPermission, hasRole, isPlatformAdmin } = usePermissionPort();

  return items
    .filter((item) => {
      if (!item) return false;

      if (item.requirePlatformAdmin) {
        return isPlatformAdmin();
      }
      if (item.role) {
        return hasRole(item.role);
      }
      if (item.permission) {
        return hasPermission(item.permission);
      }
      return true;
    })
    .map((item) => {
      if (!item) return null;
       
      const { permission: _permission, role: _role, requirePlatformAdmin: _requirePlatformAdmin, ...rest } = item;
      return rest;
    })
    .filter(Boolean);
}
