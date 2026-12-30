import { useMemo } from 'react';
import { UNAUTHENTICATED_SESSION, useSessionPort } from '../contracts/session-port';
import { buildAccessSnapshot } from './bootstrap';

/**
 * Bootstrap 状态
 */
export type BootstrapStatus = 'initializing' | 'unauthenticated' | 'authenticated' | 'error';

/**
 * Bootstrap 状态结果
 */
export interface BootstrapState {
  /** Bootstrap 状态 */
  status: BootstrapStatus;
  /** 是否正在加载 */
  isLoading: boolean;
  /** 是否出错 */
  isError: boolean;
  /** 是否已完成 bootstrap（无论成功失败） */
  isReady: boolean;
  /** 访问快照（仅在 authenticated 状态下有效） */
  access: ReturnType<typeof buildAccessSnapshot>;
}

/**
 * Bootstrap 流程 Hook
 *
 * @description
 * 管理应用启动阶段的访问初始化流程（会话快照经 SessionPortProvider 注入）：
 *
 * 1. 检查是否有 token
 * 2. 如果有 token，等待会话资源就绪
 * 3. 构建 access snapshot
 * 4. 返回明确的 bootstrap 状态
 *
 * 状态转换：
 * - `initializing` → `unauthenticated` （无 token）
 * - `initializing` → `authenticated` （有 token 且资源加载成功）
 * - `initializing` → `error` （资源加载失败）
 *
 * 使用示例：
 * ```tsx
 * function ProtectedPage() {
 *   const bootstrap = useBootstrap();
 *
 *   if (bootstrap.isLoading) {
 *     return <Loading />;
 *   }
 *
 *   if (bootstrap.status === 'unauthenticated') {
 *     return <Navigate to="/login" />;
 *   }
 *
 *   // bootstrap.status === 'authenticated'
 *   return <PageContent />;
 * }
 * ```
 */
export function useBootstrap(): BootstrapState {
  const session = useSessionPort() ?? UNAUTHENTICATED_SESSION;
  const hasToken = session.hasAccessToken;

  const status = useMemo<BootstrapStatus>(() => {
    // 1. 正在加载资源
    if (session.isLoading) {
      return 'initializing';
    }

    // 2. 没有 token → 未登录
    if (!hasToken) {
      return 'unauthenticated';
    }

    // 3. 有 token 但加载出错 → 错误状态
    if (session.isError) {
      return 'error';
    }

    // 4. 有 token 且加载成功 → 已登录
    if (session.isAuthenticated) {
      return 'authenticated';
    }

    // 默认未登录
    return 'unauthenticated';
  }, [hasToken, session.isLoading, session.isError, session.isAuthenticated]);

  const access = useMemo(
    () =>
      buildAccessSnapshot({
        user: session.user,
        permissions: session.permissions,
        isAuthenticated: session.isAuthenticated,
        isReady: !session.isLoading,
      }),
    [session.user, session.permissions, session.isAuthenticated, session.isLoading],
  );

  return {
    status,
    isLoading: session.isLoading,
    isError: session.isError,
    isReady: !session.isLoading,
    access,
  };
}
