import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useBootstrap } from '@zhenbei/unilibs-react-runtime';

/**
 * Bootstrap Guard 的公开页面配置
 */
interface BootstrapGuardConfig {
  /** 是否是公开页面（不需要 bootstrap） */
  isPublicPage?: boolean;
  /** 未登录时的跳转目标（默认 '/login'） */
  loginTo?: string;
  /** Bootstrap 出错时的跳转目标（默认 null，不跳转） */
  errorTo?: string | null;
}

/**
 * Bootstrap Guard 组件
 *
 * @description
 * 负责：
 * 1. 等待 access bootstrap 完成
 * 2. 自动跳转未登录用户到登录页
 * 3. 确保保护页面不会在 access 未就绪时提前渲染
 *
 * 公开页面：传入 `isPublicPage={true}`，不会等待 bootstrap
 * 受保护页面：默认行为，等待 bootstrap 完成
 *
 * 使用示例：
 * ```tsx
 * // 公开页面
 * <BootstrapGuard isPublicPage>
 *   <LoginPage />
 * </BootstrapGuard>
 *
 * // 受保护页面
 * <BootstrapGuard>
 *   <DashboardPage />
 * </BootstrapGuard>
 * ```
 */
export function BootstrapGuard({
  children,
  isPublicPage = false,
  loginTo = '/login',
  errorTo = null,
}: BootstrapGuardConfig & { children: React.ReactNode }) {
  const bootstrap = useBootstrap();
  const router = useRouter();

  // 公开页面：直接渲染，不等待 bootstrap
  if (isPublicPage) {
    return <>{children}</>;
  }

  // 受保护页面：处理 bootstrap 状态
  useEffect(() => {
    // 正在初始化：等待
    if (bootstrap.isLoading) {
      return;
    }

    // 未登录：跳转到登录页
    if (bootstrap.status === 'unauthenticated') {
      router.navigate({ to: loginTo });
      return;
    }

    // Bootstrap 出错：可选跳转
    if (bootstrap.status === 'error' && errorTo) {
      router.navigate({ to: errorTo });
      return;
    }
  }, [bootstrap.status, bootstrap.isLoading, router, loginTo, errorTo]);

  // 正在加载：显示加载状态（可选，也可返回 null）
  if (bootstrap.isLoading) {
    return null;
  }

  // 未登录或出错：不渲染内容（等待 useEffect 跳转）
  if (bootstrap.status === 'unauthenticated' || (bootstrap.status === 'error' && errorTo)) {
    return null;
  }

  // 已认证且就绪：渲染内容
  if (bootstrap.status === 'authenticated') {
    return <>{children}</>;
  }

  // 其他状态（error 且未配置 errorTo）：渲染内容
  return <>{children}</>;
}
