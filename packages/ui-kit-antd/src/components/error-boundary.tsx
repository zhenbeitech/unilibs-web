/**
 * 全局错误边界组件
 *
 * @description
 * 捕获子组件树中的 JavaScript 错误，记录错误日志，并显示降级 UI
 *
 * @features
 * - 捕获组件错误和错误信息
 * - 记录错误到监控系统
 * - 显示友好的错误降级 UI
 * - 提供重试机制
 *
 * @example
 * ```tsx
 * <ErrorBoundary>
 *   <App />
 * </ErrorBoundary>
 * ```
 */

import { Component, Suspense, useCallback, useState } from 'react';
import { Button, Result } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { ErrorInfo, ReactElement, ReactNode } from 'react';

/**
 * vite 宿主的构建期 DEV 旗标（静态替换；类型接缝读取——非 vite 环境恒
 * undefined 走非开发分支，不依赖宿主提供 vite/client 类型）
 */
const isDevEnvironment = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV === true;

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactElement | null;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

/**
 * 错误降级 UI 组件
 */
function ErrorFallback({ error, resetError }: { error?: Error; resetError: () => void }) {
  const handleReload = () => {
    window.location.reload();
  };

  return (
    <div className='flex min-h-screen items-center justify-center bg-background p-4'>
      <Result
        status='error'
        title='页面出错了'
        subTitle={
          <div className='max-w-md'>
            <p className='mb-4'>抱歉，页面遇到了一些问题。</p>
            {/* DEV 为 vite 构建期内置常量（静态替换），非 vite 宿主恒为 undefined */}
            {isDevEnvironment && error && (
              <details className='mt-4'>
                <summary className='cursor-pointer text-sm text-gray-500'>错误详情（开发模式）</summary>
                <pre className='mt-2 overflow-auto rounded bg-gray-100 p-2 text-xs'>{error.stack}</pre>
              </details>
            )}
          </div>
        }
        extra={
          <div className='flex gap-2'>
            <Button type='primary' icon={<ReloadOutlined />} onClick={handleReload}>
              刷新页面
            </Button>
            <Button onClick={resetError}>返回上一页</Button>
          </div>
        }
      />
    </div>
  );
}

/**
 * 错误边界类组件
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // 记录错误到控制台
    console.error('[ErrorBoundary] 捕获到错误:', error, errorInfo);

    // 记录错误到监控系统
    this.logError(error, errorInfo);

    // 调用自定义错误处理器
    this.props.onError?.(error, errorInfo);
  }

  /**
   * 记录错误到监控系统
   */
  private logError(error: Error, errorInfo: ErrorInfo) {
    const errorLog = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    // TODO: 发送到监控系统（如 Sentry）
    // sendToMonitoring(errorLog);

    // 开发模式下输出完整错误信息
    // DEV 为 vite 构建期内置常量（静态替换），非 vite 宿主恒为 undefined
    if (isDevEnvironment) {
      console.group('[ErrorBoundary] 错误详情');
      console.error('错误对象:', error);
      console.error('组件堆栈:', errorInfo.componentStack);
      console.error('错误日志:', errorLog);
      console.groupEnd();
    }

    // 存储到 sessionStorage 用于调试
    try {
      sessionStorage.setItem('error-boundary-last-error', JSON.stringify(errorLog));
    } catch {
      // 忽略存储错误
    }
  }

  /**
   * 重置错误状态
   */
  public resetErrorBoundary(): void {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  }

  override render() {
    if (this.state.hasError) {
      // 使用自定义 fallback 或默认降级 UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <ErrorFallback error={this.state.error} resetError={() => this.resetErrorBoundary()} />;
    }

    return this.props.children;
  }
}

/**
 * 错误边界 Hook（函数组件使用）
 *
 * @description
 * 提供 useErrorBoundary Hook 用于函数组件中抛出错误
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const throwError = useErrorBoundary();
 *
 *   const handleClick = () => {
 *     try {
 *       // 可能出错的代码
 *     } catch (error) {
 *       throwError(error);
 *     }
 *   };
 *
 *   return <Button onClick={handleClick}>点击</Button>
 * }
 * ```
 */
export function useErrorBoundary() {
  const [state, setState] = useState<{ error: Error | null }>({ error: null });

  const throwError = useCallback((error: Error) => {
    setState({ error });
  }, []);

  const resetError = useCallback(() => {
    setState({ error: null });
  }, []);

  // 抛出错误以触发 ErrorBoundary
  if (state.error) {
    throw state.error;
  }

  return { throwError, resetError };
}

/**
 * 异步错误边界组件
 *
 * @description
 * 捕获异步操作中的错误（如数据获取、Promise 等）
 *
 * @example
 * ```tsx
 * <AsyncErrorBoundary fallback={<Loading />}>
 *   <UserList userId={userId} />
 * </AsyncErrorBoundary>
 * ```
 */
export function AsyncErrorBoundary({ children, fallback }: ErrorBoundaryProps) {
  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ErrorBoundary>
  );
}

/**
 * 错误日志工具函数
 *
 * @description
 * 提供便捷的错误日志记录函数
 *
 * @example
 * ```tsx
 * import { logError } from '@zhenbei/unilibs-ui-kit-antd';
 *
 * try {
 *   await someAsyncOperation();
 * } catch (error) {
 *   logError(error, { context: '用户登录', userId: '123' });
 * }
 * ```
 */
export function logError(error: Error, context?: Record<string, unknown>) {
  const errorLog = {
    message: error.message,
    stack: error.stack,
    context,
    timestamp: new Date().toISOString(),
  };

  console.error('[ErrorLogger]', errorLog);

  // TODO: 发送到监控系统
  // sendToMonitoring(errorLog);
}

export default ErrorBoundary;
