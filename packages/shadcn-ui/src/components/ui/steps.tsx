import * as React from 'react';
import { cn } from '../../lib/utils';
import { CheckIcon } from '@zhenbei/unilibs-icons';

export interface StepItem {
  title: React.ReactNode;
  description?: React.ReactNode;
}

export interface StepsProps {
  current: number;
  items: ReadonlyArray<StepItem>;
  className?: string;
}

function Steps({ current, items, className }: StepsProps) {
  return (
    <ol data-slot='steps' className={cn('flex flex-wrap items-start gap-4', className)}>
      {items.map((item, idx) => {
        const done = idx < current;
        const active = idx === current;
        return (
          <li key={idx} className='flex min-w-0 flex-1 items-start gap-2.5'>
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary text-foreground',
                !done && !active && 'border-border text-muted-foreground',
              )}
            >
              {done ? <CheckIcon className='size-3.5' /> : idx + 1}
            </span>
            <div className='min-w-0'>
              <div className={cn('text-sm font-medium', active || done ? 'text-foreground' : 'text-muted-foreground')}>{item.title}</div>
              {item.description ? <div className='text-xs text-muted-foreground'>{item.description}</div> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export { Steps };
