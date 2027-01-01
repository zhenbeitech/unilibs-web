import * as React from 'react';
import { cn } from '../../lib/utils';
import { InboxIcon } from '@zhenbei/unilibs-icons';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

function EmptyState({ icon, title = '暂无数据', description, action, className }: EmptyStateProps) {
  return (
    <div data-slot='empty-state' className={cn('flex flex-col items-center justify-center gap-2 py-12 text-center', className)}>
      <div className='flex size-10 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground'>
        {icon ?? <InboxIcon className='size-5' />}
      </div>
      <div className='text-sm font-medium text-foreground'>{title}</div>
      {description ? <p className='max-w-sm text-xs text-muted-foreground'>{description}</p> : null}
      {action ? <div className='mt-2'>{action}</div> : null}
    </div>
  );
}

export { EmptyState };
