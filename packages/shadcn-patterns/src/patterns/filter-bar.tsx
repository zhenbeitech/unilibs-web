import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface FilterBarProps {
  left?: React.ReactNode;
  right?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Borderless Supabase Studio filter/action toolbar — sits directly above a
 * DataTable or card grid without nested outer card borders.
 */
export function FilterBar({ left, right, children, className }: FilterBarProps) {
  return (
    <div
      data-slot='filter-bar'
      className={cn('flex flex-wrap items-center justify-between gap-2.5', className)}
    >
      <div className='flex min-w-0 flex-1 flex-wrap items-center gap-2'>
        {left}
        {children}
      </div>
      {right ? <div className='flex shrink-0 flex-wrap items-center gap-2'>{right}</div> : null}
    </div>
  );
}
