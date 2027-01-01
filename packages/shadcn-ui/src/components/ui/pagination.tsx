import { cn } from '../../lib/utils';
import { BackChevronIcon, NextIcon } from '@zhenbei/unilibs-icons';
import { Button } from './button';

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  pageSizeOptions?: ReadonlyArray<number>;
  onChange: (page: number, pageSize: number) => void;
  showTotal?: boolean;
  className?: string;
}

function Pagination({ page, pageSize, total, pageSizeOptions = [10, 20, 50, 100], onChange, showTotal = true, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const current = Math.min(Math.max(1, page), totalPages);

  return (
    <div data-slot='pagination' className={cn('flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground', className)}>
      <div className='tabular-nums'>{showTotal ? `共 ${total} 条 · 第 ${current} / ${totalPages} 页` : null}</div>
      <div className='flex items-center gap-2'>
        {pageSizeOptions.length > 0 ? (
          <select
            aria-label='每页条数'
            value={pageSize}
            onChange={(e) => onChange(1, Number(e.target.value))}
            className='h-7 rounded-md border border-input bg-transparent px-2 text-xs text-foreground outline-none focus:border-ring'
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size} 条/页
              </option>
            ))}
          </select>
        ) : null}
        <Button variant='outline' size='icon-sm' aria-label='上一页' disabled={current <= 1} onClick={() => onChange(current - 1, pageSize)}>
          <BackChevronIcon className='size-3.5' />
        </Button>
        <span className='min-w-12 text-center font-mono text-xs text-foreground tabular-nums'>
          {current} / {totalPages}
        </span>
        <Button variant='outline' size='icon-sm' aria-label='下一页' disabled={current >= totalPages} onClick={() => onChange(current + 1, pageSize)}>
          <NextIcon className='size-3.5' />
        </Button>
      </div>
    </div>
  );
}

export { Pagination };
