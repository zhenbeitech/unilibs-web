import { buildRsqlSort, camelToSnake, type PaginationMeta } from "@zhenbei/unilibs-rest-client";
/** ProTable 分页参数（表格状态） */
export interface ProTablePagination {
  current?: number;
  pageSize?: number;
}

/** ProTable 单列排序器状态 */
export interface ProTableSorter {
  field?: string | Array<string>;
  order?: "ascend" | "descend" | string;
}

/** 标准列表查询参数（`page` 1-based / `size` / `sort`） */
export interface StandardListParams {
  page: number;
  size: number;
  sort?: string;
}

/**
 * ProTable 表格状态 → 标准列表参数。
 *
 * @param pagination - ProTable pagination（`current` 1-based）
 * @param sorter - ProTable 单列 sorter（`order: 'descend'` → `-field`，'ascend' → `field`；
 *   字段自动 camelCase → snake_case，ProTable dataIndex 直接可用）
 * @returns `{ page, size, sort? }`；sorter 为空/无 order 时省略 sort
 *
 * @example
 * ```ts
 * proTableToStandardParams({ current: 2, pageSize: 20 }, { field: 'createdAt', order: 'descend' });
 * // { page: 2, size: 20, sort: '-created_at' }
 * ```
 */
export function proTableToStandardParams(
  pagination: ProTablePagination,
  sorter?: ProTableSorter,
): StandardListParams {
  const page = pagination.current && pagination.current > 0 ? Math.floor(pagination.current) : 1;
  const size =
    pagination.pageSize && pagination.pageSize > 0 ? Math.floor(pagination.pageSize) : 20;

  const sorterField = sorter?.field;
  const rawField = Array.isArray(sorterField) ? sorterField.join(".") : sorterField;
  const order = sorter?.order;
  // ProTable 仅在点击排序后才有 order；无 order = 未排序，省略 sort
  const sort =
    rawField && (order === "descend" || order === "ascend")
      ? buildRsqlSort([
          { field: camelToSnake(String(rawField)), order: order === "descend" ? "desc" : "asc" },
        ])
      : undefined;

  return sort ? { page, size, sort } : { page, size };
}

/**
 * ProTable request 模式 → 标准列表参数。
 *
 * `request(params, sort)` 的第二参是按列 dataIndex 聚合的排序对象
 * （`{ createdAt: 'descend' }`），本函数将其转为单列 sorter 后委托
 * {@link proTableToStandardParams}（同样做 camelCase → snake_case 映射）。
 *
 * @param pagination - ProTable request 第一参中的分页字段（`current` 1-based）
 * @param sort - ProTable request 第二参（排序对象；无有效排序时传 undefined）
 *
 * @example
 * ```ts
 * proTableRequestToStandardParams({ current: 1, pageSize: 10 }, { createdAt: 'descend' });
 * // { page: 1, size: 10, sort: '-created_at' }
 * ```
 */
export function proTableRequestToStandardParams(
  pagination: ProTablePagination,
  sort?: Record<string, "ascend" | "descend" | string | undefined>,
): StandardListParams {
  const entry = Object.entries(sort ?? {}).find(
    ([, order]) => order === "ascend" || order === "descend",
  );
  return proTableToStandardParams(
    pagination,
    entry ? { field: entry[0], order: entry[1] } : undefined,
  );
}

/** ProTable 分页状态（R5 page → ProTable current；与 utils proTableToStandardParams 互为反向，纯形状映射零 antd 依赖） */
export function toProTablePagination(meta: PaginationMeta): {
  current: number;
  pageSize: number;
  total: number;
} {
  return { current: meta.page, pageSize: meta.size, total: meta.total };
}
