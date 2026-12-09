/**
 * PageState 组件
 *
 * @description 统一页面状态显示组件，支持 loading、empty、error、unauthorized、no-context 五种状态
 */

import { Alert, Button, Empty, Result, Spin } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { forwardRef } from 'react';
import type { ReactNode } from 'react';

// ============================================================================

/**
 * PageState 状态类型
 */
export type PageStateType = 'loading' | 'empty' | 'error' | 'unauthorized' | 'no-context';

/**
 * PageState 基础属性
 */
export interface PageStateProps {
  /**
   * 状态类型
   */
  type: PageStateType;

  /**
   * 自定义内容
   */
  children?: ReactNode;

  /**
   * 标题（用于 error、unauthorized、no-context）
   */
  title?: string;

  /**
   * 描述信息
   */
  description?: string;

  /**
   * 错误对象（用于 error 状态）
   */
  error?: Error | unknown;

  /**
   * 空状态图片（用于 empty 状态）
   */
  emptyImage?: ReactNode | string;

  /**
   * 空状态图片样式（用于 empty 状态）
   */
  emptyImageStyle?: React.CSSProperties;

  /**
   * 是否显示重试按钮
   */
  showRetry?: boolean;

  /**
   * 重试按钮文本
   */
  retryText?: string;

  /**
   * 重试回调
   */
  onRetry?: () => void;

  /**
   * 自定义操作按钮
   */
  extra?: ReactNode;

  /**
   * 容器样式
   */
  className?: string;

  /**
   * 容器样式
   */
  style?: React.CSSProperties;
}

// ============================================================================

/**
 * PageState 组件
 *
 * @example
 * ```tsx
 * // Loading 状态
 * <PageState type="loading" />
 *
 * // Empty 状态
 * <PageState
 *   type="empty"
 *   description="暂无数据"
 *   showRetry
 *   onRetry={() => refetch()}
 * />
 *
 * // Error 状态
 * <PageState
 *   type="error"
 *   title="加载失败"
 *   error={error}
 *   showRetry
 *   onRetry={() => refetch()}
 * />
 *
 * // Unauthorized 状态
 * <PageState
 *   type="unauthorized"
 *   title="无权限访问"
 *   description="您没有权限访问此页面"
 *   extra={<Button onClick={() => navigate({ to: '/' })}>返回首页</Button>}
 * />
 * ```
 */
export const PageState = forwardRef<HTMLDivElement, PageStateProps>(
  (
    {
      type,
      children,
      title,
      description,
      error,
      emptyImage,
      emptyImageStyle,
      showRetry = false,
      retryText = '重试',
      onRetry,
      extra,
      className,
      style,
    },
    ref,
  ) => {
    const containerStyle: React.CSSProperties = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '400px',
      padding: '40px 20px',
      ...style,
    };

    // ============================================================================
    // Loading 状态
    // ============================================================================
    if (type === 'loading') {
      return (
        <div ref={ref} className={className} style={containerStyle}>
          <Spin size="large" tip={description || '加载中...'} />
        </div>
      );
    }

    // ============================================================================
    // Empty 状态
    // ============================================================================
    if (type === 'empty') {
      return (
        <div ref={ref} className={className} style={containerStyle}>
          <Empty
            image={emptyImage || Empty.PRESENTED_IMAGE_SIMPLE}
            imageStyle={emptyImageStyle}
            description={description || '暂无数据'}
          >
            {children}
            {showRetry && onRetry && (
              <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
                {retryText}
              </Button>
            )}
          </Empty>
        </div>
      );
    }

    // ============================================================================
    // Error 状态
    // ============================================================================
    if (type === 'error') {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const defaultTitle = title || '加载失败';

      return (
        <div ref={ref} className={className} style={containerStyle}>
          <Result
            status="error"
            title={defaultTitle}
            subTitle={description || errorMessage || '未知错误'}
            extra={
              <>
                {showRetry && onRetry && (
                  <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
                    {retryText}
                  </Button>
                )}
                {extra}
              </>
            }
          />
        </div>
      );
    }

    // ============================================================================
    // Unauthorized 状态
    // ============================================================================
    if (type === 'unauthorized') {
      return (
        <div ref={ref} className={className} style={containerStyle}>
          <Result
            status="403"
            title={title || '403'}
            subTitle={description || '抱歉，您没有权限访问此内容'}
            extra={extra}
          />
        </div>
      );
    }

    // ============================================================================
    // No-context 状态
    // ============================================================================
    if (type === 'no-context') {
      return (
        <div ref={ref} className={className} style={{ padding: '20px', ...style }}>
          <Alert
            title={title || '缺少上下文'}
            description={description || '无法获取必要的上下文信息，请检查路由参数或返回上一页'}
            type="warning"
            showIcon
            action={
              <>
                {showRetry && onRetry && (
                  <Button size="small" icon={<ReloadOutlined />} onClick={onRetry}>
                    {retryText}
                  </Button>
                )}
                {extra}
              </>
            }
          />
        </div>
      );
    }

    // ============================================================================
    // Fallback
    // ============================================================================
    return null;
  },
);

PageState.displayName = 'PageState';

// ============================================================================
// 辅助组件
// ============================================================================

/**
 * PageState.Loading - Loading 状态快捷方式
 */
export function PageStateLoading(props: Pick<PageStateProps, 'description' | 'className' | 'style'>) {
  return <PageState type="loading" {...props} />;
}

/**
 * PageState.Empty - Empty 状态快捷方式
 */
export function PageStateEmpty(
  props: Pick<PageStateProps, 'description' | 'showRetry' | 'onRetry' | 'emptyImage' | 'className' | 'style'>,
) {
  return <PageState type="empty" {...props} />;
}

/**
 * PageState.Error - Error 状态快捷方式
 */
export function PageStateError(
  props: Pick<PageStateProps, 'title' | 'description' | 'error' | 'showRetry' | 'onRetry' | 'extra' | 'className' | 'style'>,
) {
  return <PageState type="error" {...props} />;
}

/**
 * PageState.Unauthorized - Unauthorized 状态快捷方式
 */
export function PageStateUnauthorized(
  props: Pick<PageStateProps, 'title' | 'description' | 'extra' | 'className' | 'style'>,
) {
  return <PageState type="unauthorized" {...props} />;
}

/**
 * PageState.NoContext - No-context 状态快捷方式
 */
export function PageStateNoContext(
  props: Pick<PageStateProps, 'title' | 'description' | 'showRetry' | 'onRetry' | 'extra' | 'className' | 'style'>,
) {
  return <PageState type="no-context" {...props} />;
}
