import * as React from 'react';
import { cn } from '../../lib/utils';
import { NextIcon } from '@zhenbei/unilibs-icons';

export interface BreadcrumbItem {
  label: React.ReactNode;
  href?: string;
  onClick?: () => void;
}

export interface BreadcrumbProps {
  items: ReadonlyArray<BreadcrumbItem>;
  className?: string;
}

function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav data-slot='breadcrumb' aria-label='面包屑导航' className={cn('flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <ol className='flex flex-wrap items-center gap-1.5'>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={idx} className='inline-flex items-center gap-1.5'>
              {idx > 0 ? <NextIcon className='size-3 text-muted-foreground/60' /> : null}
              {isLast ? (
                <span aria-current='page' className='font-medium text-foreground'>
                  {item.label}
                </span>
              ) : item.href ? (
                <a
                  href={item.href}
                  onClick={(e) => {
                    if (item.onClick && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      item.onClick();
                    }
                  }}
                  className='transition-colors hover:text-foreground'
                >
                  {item.label}
                </a>
              ) : item.onClick ? (
                <button type='button' onClick={item.onClick} className='transition-colors hover:text-foreground'>
                  {item.label}
                </button>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumb };
