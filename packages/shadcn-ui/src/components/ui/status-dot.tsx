import * as React from 'react';
import { cn } from '../../lib/utils';

export interface StatusDotProps {
  status?: 'default' | 'success' | 'warning' | 'destructive' | 'processing';
  label?: React.ReactNode;
  className?: string;
}

const STATUS_DOT_CLASSES: Record<NonNullable<StatusDotProps['status']>, string> = {
  default: 'bg-muted-foreground',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
  processing: 'bg-primary animate-pulse',
};

function StatusDot({ status = 'default', label, className }: StatusDotProps) {
  return (
    <span data-slot='status-dot' className={cn('inline-flex items-center gap-1.5 text-xs text-foreground', className)}>
      <span className={cn('size-2 shrink-0 rounded-full', STATUS_DOT_CLASSES[status])} />
      {label ? <span>{label}</span> : null}
    </span>
  );
}

export { StatusDot };
