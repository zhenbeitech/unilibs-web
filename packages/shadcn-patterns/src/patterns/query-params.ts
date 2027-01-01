export interface TableQueryPagination {
  page?: number;
  size?: number;
  current?: number;
  pageSize?: number;
}

export interface TableQuerySorter {
  field?: string | Array<string>;
  order?: 'asc' | 'desc' | 'ascend' | 'descend' | string;
}

export interface StandardListQueryParams {
  page: number;
  size: number;
  sort?: string;
}

function camelToSnakeCase(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

export function tableParamsToStandardQuery(
  pagination: TableQueryPagination,
  sorter?: TableQuerySorter,
): StandardListQueryParams {
  const rawPage = pagination.page ?? pagination.current ?? 1;
  const rawSize = pagination.size ?? pagination.pageSize ?? 20;
  const page = rawPage > 0 ? Math.floor(rawPage) : 1;
  const size = rawSize > 0 ? Math.floor(rawSize) : 20;

  const field = Array.isArray(sorter?.field) ? sorter.field.join('.') : sorter?.field;
  const order = sorter?.order;
  let sort: string | undefined;
  if (field && (order === 'desc' || order === 'descend')) {
    sort = `-${camelToSnakeCase(field)}`;
  } else if (field && (order === 'asc' || order === 'ascend')) {
    sort = camelToSnakeCase(field);
  }

  return sort ? { page, size, sort } : { page, size };
}

export function tableData<T>(data?: ReadonlyArray<T> | null): Array<T> {
  if (!data || !Array.isArray(data)) {
    return [];
  }
  return [...data];
}

export const safeTableData = tableData;
