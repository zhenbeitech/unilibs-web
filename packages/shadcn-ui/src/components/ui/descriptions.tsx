import * as React from 'react';
import { cn } from '../../lib/utils';

export interface DescriptionItem {
  key?: string;
  label: React.ReactNode;
  value: React.ReactNode;
  span?: 1 | 2 | 3;
}

export interface DescriptionsProps {
  items: ReadonlyArray<DescriptionItem>;
  columns?: 1 | 2 | 3;
  bordered?: boolean;
  className?: string;
}

const GRID_COLS: Record<1 | 2 | 3, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
};

function Descriptions({ items, columns = 2, bordered = false, className }: DescriptionsProps) {
  return (
    <dl
      data-slot='descriptions'
      className={cn(
        'grid gap-x-6 gap-y-4',
        GRID_COLS[columns],
        bordered && 'divide-y divide-border rounded-lg border border-border p-4',
        className,
      )}
    >
      {items.map((item, index) => (
        <div
          key={item.key ?? index}
          className={cn(
            'flex flex-col gap-1',
            item.span === 2 && 'md:col-span-2',
            item.span === 3 && 'md:col-span-2 lg:col-span-3',
          )}
        >
          <dt className='font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>{item.label}</dt>
          <dd className='text-sm text-foreground'>{item.value ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}

export { Descriptions };
