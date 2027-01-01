import type * as React from 'react';
import { cn } from '@zhenbei/unilibs-shadcn-ui';

export type PageContainerMaxWidth = 'narrow' | 'default' | 'wide' | 'full';

export interface PageContainerProps extends React.ComponentProps<'div'> {
  maxWidth?: PageContainerMaxWidth;
  padded?: boolean;
}

const MAX_WIDTH_CLASS: Record<PageContainerMaxWidth, string> = {
  narrow: 'max-w-[960px]',
  default: 'max-w-[1200px]',
  wide: 'max-w-[1440px]',
  full: 'max-w-none',
};

export function PageContainer({
  maxWidth = 'default',
  padded = true,
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <div
      data-slot='page-container'
      {...props}
      data-page-container='true'
      data-max-width={maxWidth}
      className={cn(
        'mx-auto w-full space-y-6',
        MAX_WIDTH_CLASS[maxWidth],
        padded && 'px-5 py-6 md:px-8',
        className,
      )}
    >
      {children}
    </div>
  );
}
