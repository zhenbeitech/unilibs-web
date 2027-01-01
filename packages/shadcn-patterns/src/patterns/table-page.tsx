import type * as React from 'react';
import { DataTable, type DataTableProps } from '../widgets/data-table';
import { FilterBar } from './filter-bar';
import { PageContainer, type PageContainerMaxWidth } from './page-container';
import { PageHeader, type PageHeaderProps } from './page-header';

export interface TablePageProps<TData> extends DataTableProps<TData> {
  header?: PageHeaderProps;
  banner?: React.ReactNode;
  filters?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  aboveTable?: React.ReactNode;
  belowTable?: React.ReactNode;
  maxWidth?: PageContainerMaxWidth;
  bare?: boolean;
}

export function TablePage<TData>({
  header,
  banner,
  filters,
  toolbarRight,
  aboveTable,
  belowTable,
  maxWidth = 'default',
  bare = false,
  ...tableProps
}: TablePageProps<TData>) {
  const content = (
    <>
      {header ? <PageHeader {...header} /> : null}
      {banner}
      {filters || toolbarRight ? <FilterBar left={filters} right={toolbarRight} /> : null}
      {aboveTable}
      <DataTable {...tableProps} />
      {belowTable}
    </>
  );

  if (bare) {
    return (
      <div data-slot='table-page' className='space-y-4'>
        {content}
      </div>
    );
  }

  return (
    <PageContainer maxWidth={maxWidth} data-slot='table-page'>
      {content}
    </PageContainer>
  );
}
