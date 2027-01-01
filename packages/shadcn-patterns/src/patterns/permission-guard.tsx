import type { ReactNode } from 'react';
import {
  canAccessRoute,
  canPerformAction,
  normalizeRouteAccess,
  toActionAccessRequirement,
  useCurrentAccess,
  type RouteMetadata,
} from '@zhenbei/unilibs-react-runtime';
import { Button, ResultState } from '@zhenbei/unilibs-shadcn-ui';

export interface PermissionGuardProps {
  children: ReactNode;
  permission?: string;
  role?: string;
  fallback?: ReactNode;
  requirePlatformAdmin?: boolean;
  onBackHome?: () => void;
}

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

export function PermissionGuard({
  children,
  permission,
  role,
  fallback,
  requirePlatformAdmin = false,
  onBackHome,
}: PermissionGuardProps) {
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
      <div className='flex min-h-screen items-center justify-center bg-background'>
        <ResultState
          status='403'
          title='403'
          subTitle='抱歉，您没有权限访问此页面。'
          extra={
            <Button
              type='button'
              variant='default'
              size='sm'
              onClick={() => {
                if (onBackHome) {
                  onBackHome();
                } else if (typeof window !== 'undefined') {
                  window.location.assign('/');
                }
              }}
            >
              返回首页
            </Button>
          }
        />
      </div>
    );

    return <>{fallback ?? defaultFallback}</>;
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
