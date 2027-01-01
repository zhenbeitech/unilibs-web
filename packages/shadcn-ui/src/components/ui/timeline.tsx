import * as React from 'react';
import { cn } from '../../lib/utils';

export interface TimelineItem {
  key?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  time?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'destructive';
}

export interface TimelineProps {
  items: ReadonlyArray<TimelineItem>;
  className?: string;
}

const DOT_TONES: Record<NonNullable<TimelineItem['tone']>, string> = {
  default: 'bg-muted-foreground',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
};

function Timeline({ items, className }: TimelineProps) {
  return (
    <ol data-slot='timeline' className={cn('relative flex flex-col gap-4 border-l border-border pl-5', className)}>
      {items.map((item, idx) => (
        <li key={item.key ?? idx} className='relative flex flex-col gap-0.5'>
          <span className={cn('absolute -left-[25px] top-1.5 size-2.5 rounded-full ring-4 ring-background', DOT_TONES[item.tone ?? 'default'])} />
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <span className='text-sm font-medium text-foreground'>{item.title}</span>
            {item.time ? <span className='font-mono text-xs text-muted-foreground'>{item.time}</span> : null}
          </div>
          {item.description ? <div className='text-xs text-muted-foreground'>{item.description}</div> : null}
        </li>
      ))}
    </ol>
  );
}

export { Timeline };
