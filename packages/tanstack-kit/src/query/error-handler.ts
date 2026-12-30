/**
 * 应用级错误处理（UI 层）
 *
 * 纯错误类型从 @zhenbei/unilibs-base 导入，UI 处理逻辑（antd 提示、QueryCache）在此文件中
 */

import * as React from 'react';
import { MutationCache, QueryCache } from '@tanstack/react-query';
import { AppError, type ValidationError } from '@zhenbei/unilibs-base';
import { feedback } from '@zhenbei/unilibs-react-runtime';

export { ApiError } from '@zhenbei/unilibs-http';
export { AppError, ValidationError, NetworkError } from '@zhenbei/unilibs-base';

export interface ErrorHandlerConfig {
  showError?: boolean;
  useModal?: boolean;
  duration?: number;
  autoRedirect?: boolean;
  customHandler?: (error: Error) => boolean | Promise<boolean>;
}

// ============================================================================
// 默认配置
// ============================================================================

const defaultConfig: ErrorHandlerConfig = {
  showError: true,
  useModal: false,
  duration: 5,
  autoRedirect: true,
};

// ============================================================================
// 错误处理函数
// ============================================================================

export function handleApiError(error: unknown, config: ErrorHandlerConfig = {}): void {
  const finalConfig = { ...defaultConfig, ...config };

  if (finalConfig.customHandler) {
    const handled = finalConfig.customHandler(error as Error);
    if (handled) {
      return;
    }
  }

  if (error instanceof AppError) {
    handleAppError(error, finalConfig);
    return;
  }

  if (error instanceof Error) {
    handleStandardError(error, finalConfig);
    return;
  }

  handleUnknownError(error, finalConfig);
}

function handleAppError(error: AppError, config: ErrorHandlerConfig): void {
  if (error.isAuthError()) {
    showError('登录已过期，请重新登录', config);
    if (config.autoRedirect) {
      setTimeout(() => {
        window.location.href = '/login';
      }, 1500);
    }
    return;
  }

  if (error.isPermissionError()) {
    showError('权限不足，无法执行此操作', config);
    return;
  }

  if (error.isNotFoundError()) {
    showError('请求的资源不存在', config);
    return;
  }

  if (error.isValidationError()) {
    const validationError = error as ValidationError;
    if (validationError.fieldErrors) {
      const firstError = Object.values(validationError.fieldErrors)[0]?.[0];
      showError(firstError || error.message, config);
    } else {
      showError(error.message || '数据验证失败', config);
    }
    return;
  }

  if (error.isServerError()) {
    showError('服务器错误，请稍后重试', config);
    return;
  }

  if (error.isNetworkError()) {
    showError(error.message || '网络连接失败，请检查网络设置', config);
    return;
  }

  showError(error.message || '操作失败', config);
}

function handleStandardError(error: Error, config: ErrorHandlerConfig): void {
  if (error.message.includes('fetch') || error.message.includes('network')) {
    showError('网络连接失败，请检查网络设置', config);
    return;
  }
  showError(error.message || '操作失败', config);
}

function handleUnknownError(error: unknown, config: ErrorHandlerConfig): void {
  console.error('[ErrorHandler] 未知错误:', error);
  showError('未知错误，请稍后重试', config);
}

function showError(errorMessage: string, config: ErrorHandlerConfig): void {
  if (!config.showError) {
    return;
  }

  if (config.useModal) {
    feedback.modal.error({
      title: '错误',
      content: errorMessage,
    });
  } else {
    feedback.message.error(errorMessage, config.duration);
  }
}

// ============================================================================
// TanStack Query 集成
// ============================================================================

export function createQueryCacheErrorHandler(_config?: ErrorHandlerConfig): QueryCache {
  return new QueryCache({
    onError: (error) => {
      console.error('[QueryCache] 查询失败:', error);
    },
  });
}

export function createMutationCacheErrorHandler(config?: ErrorHandlerConfig): MutationCache {
  return new MutationCache({
    onError: (error) => {
      handleApiError(error, config);
    },
  });
}

// ============================================================================
// 辅助函数
// ============================================================================

export function withErrorHandler<TFunc extends (...args: Array<unknown>) => Promise<unknown>>(fn: TFunc, config?: ErrorHandlerConfig): TFunc {
  return (async (...args: Array<unknown>) => {
    try {
      return await fn(...args);
    } catch (error) {
      handleApiError(error, config);
      throw error;
    }
  }) as TFunc;
}

export function useAsyncErrorBoundary(config?: ErrorHandlerConfig) {
  const [error, setError] = React.useState<Error | null>(null);

  const execute = React.useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn();
        setError(null);
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e));
        setError(err);
        handleApiError(err, config);
      }
    },
    [config],
  );

  const reset = React.useCallback(() => {
    setError(null);
  }, []);

  return { error, execute, reset };
}

export default handleApiError;
