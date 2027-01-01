import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface MetricCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  trend?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function MetricCard({
  label,
  value,
  hint,
  icon,
  trend,
  onClick,
  className,
}: MetricCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      data-slot='metric-card'
      className={cn(
        'flex flex-col justify-between gap-2 rounded-md border border-border bg-card p-4 text-left transition-colors',
        onClick && 'cursor-pointer hover:border-foreground/25 hover:bg-accent/40',
        className,
      )}
    >
      <div className='flex items-center justify-between gap-2'>
        <span className='text-xs font-medium text-muted-foreground'>{label}</span>
        {icon ? <span className='text-muted-foreground'>{icon}</span> : null}
      </div>
      <div className='flex items-baseline justify-between gap-2'>
        <span className='text-2xl font-semibold tracking-tight text-foreground tabular-nums'>{value}</span>
        {trend ? <span className='text-xs'>{trend}</span> : null}
      </div>
      {hint ? <div className='text-xs text-muted-foreground'>{hint}</div> : null}
    </Tag>
  );
}
