import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
  extra?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  breadcrumb,
  actions,
  extra,
  className,
}: PageHeaderProps) {
  const rightContent = actions ?? extra;
  return (
    <header data-slot='page-header' className={cn('flex flex-col gap-2', className)}>
      {breadcrumb ? <div className='text-xs text-muted-foreground'>{breadcrumb}</div> : null}
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='min-w-0 flex-1 space-y-1'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl font-medium tracking-tight text-foreground leading-tight'>{title}</h1>
            {badge}
          </div>
          {description ? <p className='text-sm text-muted-foreground leading-relaxed'>{description}</p> : null}
        </div>
        {rightContent ? <div className='flex shrink-0 flex-wrap items-center gap-2'>{rightContent}</div> : null}
      </div>
    </header>
  );
}
