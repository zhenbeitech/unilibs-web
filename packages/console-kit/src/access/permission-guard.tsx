import { useNavigate } from '@tanstack/react-router';
import { Button, Result } from 'antd';
import { canAccessRoute, canPerformAction, normalizeRouteAccess, toActionAccessRequirement } from '@zhenbei/unilibs-react-runtime';
import { useCurrentAccess } from '@zhenbei/unilibs-react-runtime';
import type { ReactNode } from 'react';
import type { RouteMetadata } from '@zhenbei/unilibs-react-runtime';

export interface PermissionGuardProps {
  children: ReactNode;
  permission?: string;
  /** 角色码——词汇随宿主角色体系而异，收 string */
  role?: string;
  fallback?: ReactNode;
  requirePlatformAdmin?: boolean;
}

const guardContainerClassName = 'flex min-h-screen items-center justify-center bg-background';

function buildGuardRequirement({
  permission,
  role,
  requirePlatformAdmin,
}: {
  permission?: string;
  role?: string;
  requirePlatformAdmin?: boolean;
}) {
  const actionRequirement = toActionAccessRequirement(permission);

  if (!actionRequirement && !role && !requirePlatformAdmin) {
    return undefined;
  }

  return {
    ...actionRequirement,
    roles: role ? [role] : undefined,
    requirePlatformAdmin,
  };
}

export function PermissionGuard({ children, permission, role, fallback, requirePlatformAdmin = false }: PermissionGuardProps) {
  const navigate = useNavigate();
  const access = useCurrentAccess();
  const requirement = buildGuardRequirement({
    permission,
    role,
    requirePlatformAdmin,
  });

  if (access.isLoading) {
    return null;
  }

  if (!canPerformAction(access, requirement)) {
    const defaultFallback = (
      <div className={guardContainerClassName}>
        <Result
          status='403'
          title='403'
          subTitle='抱歉，您没有权限访问此页面。'
          extra={
            <Button type='primary' onClick={() => navigate({ to: '/' })}>
              返回首页
            </Button>
          }
        />
      </div>
    );

    return <>{fallback || defaultFallback}</>;
  }

  return <>{children}</>;
}

export function usePermission() {
  const access = useCurrentAccess();

  return {
    hasPermission: (permission: string) => canPerformAction(access, toActionAccessRequirement(permission)),
    hasRole: (role: string) => canPerformAction(access, { roles: [role] }),
    isPlatformAdmin: () => canPerformAction(access, { requirePlatformAdmin: true }),
    canAccess: (requirement?: Parameters<typeof canPerformAction>[1]) => canPerformAction(access, requirement),
    canAccessRoute: (metadata?: RouteMetadata) => canAccessRoute(access, metadata),
    resolveRouteAccess: (metadata?: RouteMetadata) => normalizeRouteAccess(metadata),
    isTenantAdmin: () => Promise.resolve(false),
  };
}
