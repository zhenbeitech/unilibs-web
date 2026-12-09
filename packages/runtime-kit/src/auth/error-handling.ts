/**
 * 认证错误处理协同机制
 *
 * @description
 * 统一处理 401 错误、token 刷新、资源加载失败的协同机制
 * 确保 request layer、auth guard、bootstrap 状态协同工作。
 *
 * 会话清理动作经端口注入：宿主启动时 registerAuthSessionClear(宿主 token
 * store 的 clearSessionContext)，未注册时告警降级（同 route-access 端口模式）。
 */

import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';

let _clearSessionContext: (() => void) | null = null;

/** 宿主启动时注册会话清理动作（清 token 与租户上下文等会话信息） */
export function registerAuthSessionClear(clear: () => void): void {
  _clearSessionContext = clear;
}

function clearSessionContext(): void {
  if (!_clearSessionContext) {
    console.warn('[AuthError] 会话清理动作未注册（启动时调用 registerAuthSessionClear），跳过本地会话清理');
    return;
  }
  _clearSessionContext();
}

// ============================================================================
// 错误类型定义
// ============================================================================

/**
 * 认证错误类型
 */
export enum AuthErrorType {
  /** 401 - 未认证 */
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  /** Token 刷新失败 */
  REFRESH_FAILED = 'REFRESH_FAILED',
  /** 403 - 无权限 */
  FORBIDDEN = 'FORBIDDEN',
  /** 网络错误 */
  NETWORK_ERROR = 'NETWORK_ERROR',
  /** 服务器错误 */
  SERVER_ERROR = 'SERVER_ERROR',
  /** 资源加载失败 */
  RESOURCE_LOAD_FAILED = 'RESOURCE_LOAD_FAILED',
}

/**
 * 认证错误详情
 */
export interface AuthError {
  type: AuthErrorType;
  message: string;
  statusCode?: number;
  originalError?: unknown;
}

/**
 * 错误处理策略
 */
export enum ErrorHandlingStrategy {
  /** 自动刷新 token */
  AUTO_REFRESH = 'AUTO_REFRESH',
  /** 跳转登录页 */
  REDIRECT_LOGIN = 'REDIRECT_LOGIN',
  /** 显示错误页面 */
  SHOW_ERROR_PAGE = 'SHOW_ERROR_PAGE',
  /** 忽略（由调用方处理） */
  IGNORE = 'IGNORE',
}

// ============================================================================
// 全局错误处理
// ============================================================================

/**
 * 清理会话并跳转登录页
 *
 * @description
 * 统一的会话清理流程：
 * 1. 清除本地存储的 token 和会话信息
 * 2. 清除 React Query 缓存
 * 3. 跳转到登录页
 *
 * @param router - TanStack Router 实例
 * @param queryClient - React Query 客户端实例
 * @param reason - 登出原因（用于日志）
 */
export async function clearSessionAndRedirect(
  router: ReturnType<typeof useRouter>,
  queryClient: ReturnType<typeof useQueryClient>,
  reason: string,
): Promise<void> {
  console.warn(`🔄 [AuthError] 清理会话并跳转登录页: ${reason}`);

  // 1. 清除会话上下文
  clearSessionContext();

  // 2. 清除 React Query 缓存
  queryClient.resetQueries();

  // 3. 跳转到登录页
  await router.navigate({ to: '/login', replace: true });
}

/**
 * 处理 401 未认证错误
 *
 * @description
 * 当收到 401 错误时：
 * 1. 尝试刷新 token
 * 2. 如果刷新失败，清除会话并跳转登录
 * 3. 确保所有组件状态同步
 *
 * @param router - TanStack Router 实例
 * @param queryClient - React Query 客户端实例
 * @param error - 原始错误对象
 */
export async function handleUnauthenticatedError(
  router: ReturnType<typeof useRouter>,
  queryClient: ReturnType<typeof useQueryClient>,
  error?: unknown,
): Promise<void> {
  const errorMessage = error instanceof Error ? error.message : '未知错误';
  console.warn(`🔒 [AuthError] 收到 401 未认证错误: ${errorMessage}`);

  // 清除会话并跳转登录
  await clearSessionAndRedirect(router, queryClient, '401 Unauthorized');
}

/**
 * 处理 Token 刷新失败
 *
 * @description
 * 当 token 刷新失败时：
 * 1. 清除所有会话信息
 * 2. 清除所有缓存
 * 3. 跳转到登录页
 * 4. 显示刷新失败提示（可选）
 *
 * @param router - TanStack Router 实例
 * @param queryClient - React Query 客户端实例
 * @param error - 刷新失败的错误对象
 */
export async function handleTokenRefreshError(
  router: ReturnType<typeof useRouter>,
  queryClient: ReturnType<typeof useQueryClient>,
  error: unknown,
): Promise<void> {
  const errorMessage = error instanceof Error ? error.message : '未知错误';
  console.error(`🔄 [AuthError] Token 刷新失败: ${errorMessage}`);

  // 清除会话并跳转登录
  await clearSessionAndRedirect(router, queryClient, 'Token refresh failed');
}

/**
 * 处理资源加载失败
 *
 * @description
 * 当资源（权限、菜单等）加载失败时：
 * 1. 判断是否是认证错误（401）
 * 2. 判断是否是权限错误（403）
 * 3. 判断是否是网络错误
 * 4. 提供明确的错误反馈
 *
 * @param router - TanStack Router 实例
 * @param queryClient - React Query 客户端实例
 * @param error - 错误对象
 * @returns 错误处理策略
 */
export async function handleResourceLoadError(
  router: ReturnType<typeof useRouter>,
  queryClient: ReturnType<typeof useQueryClient>,
  error: unknown,
): Promise<ErrorHandlingStrategy> {
  // 判断错误类型
  if (error instanceof Error) {
    // 网络错误
    if (error.message.includes('fetch') || error.message.includes('network')) {
      console.error('🌐 [AuthError] 资源加载失败: 网络错误');
      return ErrorHandlingStrategy.SHOW_ERROR_PAGE;
    }

    // 401 未认证
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      await handleUnauthenticatedError(router, queryClient, error);
      return ErrorHandlingStrategy.REDIRECT_LOGIN;
    }

    // 403 无权限
    if (error.message.includes('403') || error.message.includes('Forbidden')) {
      console.error('🚫 [AuthError] 资源加载失败: 权限不足');
      return ErrorHandlingStrategy.SHOW_ERROR_PAGE;
    }
  }

  // 其他错误
  console.error('❌ [AuthError] 资源加载失败:', error);
  return ErrorHandlingStrategy.SHOW_ERROR_PAGE;
}

// ============================================================================
// React Hooks
// ============================================================================

/**
 * 使用认证错误处理
 *
 * @description
 * 提供 401、token 刷新、资源加载失败的统一处理
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const authErrorHandler = useAuthErrorHandler();
 *
 *   const { data, error } = useQuery({
 *     queryKey: ['users'],
 *     queryFn: fetchUsers,
 *     onError: (error) => {
 *       authErrorHandler.handleError(error);
 *     },
 *   });
 *
 *   // ...
 * }
 * ```
 */
export function useAuthErrorHandler() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return {
    /**
     * 处理认证错误（自动判断错误类型）
     */
    handleError: async (error: unknown) => {
      const strategy = await handleResourceLoadError(router, queryClient, error);

      switch (strategy) {
        case ErrorHandlingStrategy.REDIRECT_LOGIN:
          // 已经在 handleResourceLoadError 中处理
          break;
        case ErrorHandlingStrategy.SHOW_ERROR_PAGE:
          // 由调用方显示错误页面
          throw error;
        case ErrorHandlingStrategy.IGNORE:
          // 由调用方处理
          break;
      }
    },

    /**
     * 处理 401 未认证错误
     */
    handleUnauthenticated: async (error?: unknown) => {
      await handleUnauthenticatedError(router, queryClient, error);
    },

    /**
     * 处理 Token 刷新失败
     */
    handleRefreshFailed: async (error: unknown) => {
      await handleTokenRefreshError(router, queryClient, error);
    },

    /**
     * 处理资源加载失败
     */
    handleResourceLoadFailed: async (error: unknown) => {
      return await handleResourceLoadError(router, queryClient, error);
    },

    /**
     * 清理会话并跳转登录页
     */
    clearAndRedirect: async (reason: string) => {
      await clearSessionAndRedirect(router, queryClient, reason);
    },
  };
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 判断是否是认证错误（401）
 */
export function isAuthError(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.message.includes('401') ||
      error.message.includes('Unauthorized') ||
      error.message.includes('未认证')
    );
  }
  return false;
}

/**
 * 判断是否是网络错误
 */
export function isNetworkError(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.message.includes('fetch') ||
      error.message.includes('network') ||
      error.message.includes('NetworkError')
    );
  }
  return false;
}

/**
 * 判断是否是权限错误（403）
 */
export function isPermissionError(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.message.includes('403') ||
      error.message.includes('Forbidden') ||
      error.message.includes('无权限')
    );
  }
  return false;
}

/**
 * 获取错误处理策略
 */
export function getErrorHandlingStrategy(error: unknown): ErrorHandlingStrategy {
  if (isAuthError(error)) {
    return ErrorHandlingStrategy.REDIRECT_LOGIN;
  }

  if (isNetworkError(error)) {
    return ErrorHandlingStrategy.SHOW_ERROR_PAGE;
  }

  return ErrorHandlingStrategy.IGNORE;
}
