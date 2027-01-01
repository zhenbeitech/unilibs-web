import type * as React from 'react';
import { Button, EmptyState, ResultState, Spinner, cn } from '@zhenbei/unilibs-shadcn-ui';

export type PageStateVariant = 'loading' | 'empty' | 'error' | 'unauthorized' | 'no-context';

export interface PageStateProps {
  variant?: PageStateVariant;
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  onRetry?: () => void;
  retryText?: string;
  className?: string;
}

export function PageStateLoading({
  title = '加载中...',
  description,
  className,
}: Pick<PageStateProps, 'title' | 'description' | 'className'>) {
  return (
    <div
      data-slot='page-state-loading'
      className={cn('flex min-h-[240px] flex-col items-center justify-center gap-3 py-12 text-center', className)}
    >
      <Spinner size='lg' />
      {title ? <div className='text-sm text-muted-foreground'>{title}</div> : null}
      {description ? <div className='text-xs text-muted-foreground'>{description}</div> : null}
    </div>
  );
}

export function PageStateEmpty({
  title = '暂无数据',
  description,
  icon,
  action,
  className,
}: Pick<PageStateProps, 'title' | 'description' | 'icon' | 'action' | 'className'>) {
  return <EmptyState title={title} description={description} icon={icon} action={action} className={className} />;
}

export function PageStateError({
  title = '加载失败',
  description = '请求数据时遇到异常，请稍后重试。',
  action,
  onRetry,
  retryText = '重试',
  className,
}: Pick<PageStateProps, 'title' | 'description' | 'action' | 'onRetry' | 'retryText' | 'className'>) {
  return (
    <ResultState
      status='error'
      title={title}
      subTitle={description}
      extra={
        action ??
        (onRetry ? (
          <Button type='button' variant='outline' size='sm' onClick={onRetry}>
            {retryText}
          </Button>
        ) : null)
      }
      className={className}
    />
  );
}

export function PageStateUnauthorized({
  title = '无权访问',
  description = '当前账号没有查看此资源的权限，请联系管理员。',
  action,
  className,
}: Pick<PageStateProps, 'title' | 'description' | 'action' | 'className'>) {
  return <ResultState status='403' title={title} subTitle={description} extra={action} className={className} />;
}

export function PageStateNoContext({
  title = '请先选择工作空间',
  description = '当前页面需要在选定租户或空间上下文后才能展示。',
  action,
  className,
}: Pick<PageStateProps, 'title' | 'description' | 'action' | 'className'>) {
  return <ResultState status='info' title={title} subTitle={description} extra={action} className={className} />;
}

export function PageState({ variant = 'empty', ...props }: PageStateProps) {
  switch (variant) {
    case 'loading':
      return <PageStateLoading {...props} />;
    case 'error':
      return <PageStateError {...props} />;
    case 'unauthorized':
      return <PageStateUnauthorized {...props} />;
    case 'no-context':
      return <PageStateNoContext {...props} />;
    case 'empty':
    default:
      return <PageStateEmpty {...props} />;
  }
}
