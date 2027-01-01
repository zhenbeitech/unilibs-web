import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface PageSectionProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  noPadding?: boolean;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function PageSection({
  title,
  description,
  icon,
  actions,
  footer,
  noPadding = false,
  children,
  className,
  bodyClassName,
}: PageSectionProps) {
  const hasHeader = Boolean(title || description || actions);
  return (
    <section
      data-slot='page-section'
      className={cn(
        'overflow-hidden rounded-md border border-border bg-card text-card-foreground',
        className,
      )}
    >
      {hasHeader ? (
        <div
          data-slot='page-section-header'
          className='flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/20 px-5 py-3.5'
        >
          <div className='flex min-w-0 flex-1 items-center gap-2.5'>
            {icon ? <span className='shrink-0 text-muted-foreground'>{icon}</span> : null}
            <div className='min-w-0'>
              {title ? <h2 className='text-sm font-medium text-foreground leading-snug'>{title}</h2> : null}
              {description ? <p className='mt-0.5 text-xs text-muted-foreground'>{description}</p> : null}
            </div>
          </div>
          {actions ? <div className='flex shrink-0 items-center gap-2'>{actions}</div> : null}
        </div>
      ) : null}
      <div
        data-slot='page-section-body'
        data-no-padding={noPadding || undefined}
        className={cn(!noPadding && 'p-5', bodyClassName)}
      >
        {children}
      </div>
      {footer ? (
        <div
          data-slot='page-section-footer'
          className='flex items-center justify-end gap-2 border-t border-border bg-muted/20 px-5 py-3'
        >
          {footer}
        </div>
      ) : null}
    </section>
  );
}
