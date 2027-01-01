import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface ContentSurfaceProps extends React.ComponentProps<'div'> {
  padded?: boolean;
}

export function ContentSurface({ padded = true, className, children, ...props }: ContentSurfaceProps) {
  return (
    <div
      data-slot='content-surface'
      className={cn(
        'rounded-md border border-border bg-card text-card-foreground',
        padded && 'p-4',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
