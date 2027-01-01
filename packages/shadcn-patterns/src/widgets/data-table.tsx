import { Fragment, useMemo, useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ExpandedState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { Checkbox, EmptyState, Pagination, Spinner, cn } from '@zhenbei/unilibs-shadcn-ui';
import { DownIcon, NextIcon } from '@zhenbei/unilibs-icons';

export type { ColumnDef, SortingState, RowSelectionState };

export interface DataTableColumnMeta {
  pin?: 'left' | 'right';
  align?: 'left' | 'center' | 'right';
  width?: number | string;
}

export interface DataTablePagination {
  page: number;
  pageSize: number;
  total: number;
  pageSizeOptions?: ReadonlyArray<number>;
}

export interface DataTableProps<TData> {
  columns: Array<ColumnDef<TData, unknown>>;
  data: Array<TData>;
  rowKey: (row: TData, index: number) => string;
  loading?: boolean;
  empty?: ReactNode;
  pagination?: DataTablePagination | false;
  onPaginationChange?: (page: number, pageSize: number) => void;
  selectable?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (next: RowSelectionState) => void;
  sorting?: SortingState;
  onSortingChange?: (next: SortingState) => void;
  renderExpandedRow?: (row: TData) => ReactNode;
  scrollMinWidth?: number;
  onRowClick?: (row: TData) => void;
  className?: string;
}

export function DataTable<TData>({
  columns,
  data,
  rowKey,
  loading = false,
  empty,
  pagination = false,
  onPaginationChange,
  selectable = false,
  rowSelection,
  onRowSelectionChange,
  sorting: controlledSorting,
  onSortingChange,
  renderExpandedRow,
  scrollMinWidth,
  onRowClick,
  className,
}: DataTableProps<TData>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalSelection, setInternalSelection] = useState<RowSelectionState>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});

  const sorting = controlledSorting ?? internalSorting;
  const selection = rowSelection ?? internalSelection;

  const composedColumns = useMemo<Array<ColumnDef<TData, unknown>>>(() => {
    const prefix: Array<ColumnDef<TData, unknown>> = [];

    if (renderExpandedRow) {
      prefix.push({
        id: '__expand',
        header: () => null,
        size: 36,
        cell: ({ row }) => {
          const isExpanded = row.getIsExpanded();
          return (
            <button
              type='button'
              aria-label={isExpanded ? '收起行' : '展开行'}
              aria-expanded={isExpanded}
              onClick={(e) => {
                e.stopPropagation();
                row.toggleExpanded();
              }}
              className='inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground'
            >
              {isExpanded ? <DownIcon className='size-3.5' /> : <NextIcon className='size-3.5' />}
            </button>
          );
        },
      });
    }

    if (selectable) {
      prefix.push({
        id: '__select',
        size: 40,
        header: ({ table }) => (
          <Checkbox
            aria-label='全选当前页'
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
            onCheckedChange={(checked) => table.toggleAllPageRowsSelected(Boolean(checked))}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            aria-label='选择行'
            checked={row.getIsSelected()}
            onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
          />
        ),
      });
    }

    return [...prefix, ...columns];
  }, [columns, renderExpandedRow, selectable]);

  const table = useReactTable({
    data,
    columns: composedColumns,
    getRowId: (row, index) => rowKey(row, index),
    state: {
      sorting,
      rowSelection: selection,
      expanded,
    },
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      if (controlledSorting === undefined) setInternalSorting(next);
      onSortingChange?.(next);
    },
    onRowSelectionChange: (updater) => {
      const next = typeof updater === 'function' ? updater(selection) : updater;
      if (rowSelection === undefined) setInternalSelection(next);
      onRowSelectionChange?.(next);
    },
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: renderExpandedRow ? getExpandedRowModel() : undefined,
    enableRowSelection: selectable,
  });

  const rows = table.getRowModel().rows;
  const colCount = table.getAllLeafColumns().length;

  return (
    <div
      data-slot='data-table'
      className={cn('relative overflow-hidden rounded-[var(--radius-card,8px)] border border-border bg-[var(--surface-row)]', className)}
    >
      {loading ? (
        <div className='absolute inset-0 z-20 flex items-center justify-center bg-background/60 backdrop-blur-[1px]'>
          <Spinner size='md' label='加载中...' />
        </div>
      ) : null}

      <div className='w-full overflow-x-auto'>
        <table className='w-full border-collapse text-left text-[13px]' style={scrollMinWidth ? { minWidth: scrollMinWidth } : undefined}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className='border-b border-border bg-[var(--surface-header)]'>
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta as DataTableColumnMeta | undefined;
                  const pinRight = meta?.pin === 'right';
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      data-sticky={pinRight ? 'right' : undefined}
                      style={meta?.width ? { width: meta.width } : undefined}
                      className={cn(
                        'px-[var(--cell-px,14px)] py-[var(--cell-head-py,10px)] font-mono text-[11px] font-medium tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase',
                        meta?.align === 'right' && 'text-right',
                        meta?.align === 'center' && 'text-center',
                        pinRight && 'sticky right-0 z-10 border-l border-border bg-[var(--surface-header)]',
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type='button'
                          onClick={header.column.getToggleSortingHandler()}
                          className='inline-flex items-center gap-1 hover:text-foreground'
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getIsSorted() === 'asc' ? ' ↑' : header.column.getIsSorted() === 'desc' ? ' ↓' : ''}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className='p-0'>
                  {empty ?? <EmptyState title='暂无数据' />}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <Fragment key={row.id}>
                  <tr
                    data-state={row.getIsSelected() ? 'selected' : undefined}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'group/row border-b border-border bg-[var(--surface-row)] transition-colors last:border-b-0 hover:bg-muted data-[state=selected]:bg-muted',
                      onRowClick && 'cursor-pointer',
                    )}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as DataTableColumnMeta | undefined;
                      const pinRight = meta?.pin === 'right';
                      return (
                        <td
                          key={cell.id}
                          data-sticky={pinRight ? 'right' : undefined}
                          className={cn(
                            'px-[var(--cell-px,16px)] py-[var(--cell-py,12px)] align-middle text-foreground',
                            meta?.align === 'right' && 'text-right',
                            meta?.align === 'center' && 'text-center',
                            pinRight && 'sticky right-0 z-10 border-l border-border bg-[var(--surface-row)] transition-colors group-hover/row:bg-muted',
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                  {renderExpandedRow && row.getIsExpanded() ? (
                    <tr className='border-b border-border bg-card/60'>
                      <td colSpan={colCount} className='px-6 py-4'>
                        {renderExpandedRow(row.original)}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && onPaginationChange ? (
        <div
          data-slot='data-table-pagination'
          className='border-t border-border bg-card px-[var(--cell-px,14px)] py-[var(--table-footer-py,10px)]'
        >
          <Pagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            total={pagination.total}
            pageSizeOptions={pagination.pageSizeOptions}
            onChange={onPaginationChange}
          />
        </div>
      ) : null}
    </div>
  );
}
