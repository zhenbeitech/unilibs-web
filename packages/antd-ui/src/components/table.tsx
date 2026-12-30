import { Table as AntTable } from 'antd';
import type { TableProps as AntTableProps } from 'antd';

export interface TablePaginationConfig {
  current: number;
  pageSize: number;
  total: number;
  onChange?: (page: number, pageSize: number) => void;
}

/**
 * 通用表格组件
 * 对 Ant Design Table 的轻封装，仅统一常用分页配置。
 */
export interface TableProps<T extends object> extends Omit<AntTableProps<T>, 'dataSource' | 'pagination'> {
  data?: ReadonlyArray<T>;
  pagination?: TablePaginationConfig | false;
}

export function Table<T extends object>({ data = [], pagination, ...restProps }: TableProps<T>) {
  const resolvedPagination =
    pagination === false
      ? false
      : pagination
        ? {
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            onChange: pagination.onChange,
            showSizeChanger: true,
            showQuickJumper: true,
          }
        : undefined;

  return <AntTable<T> dataSource={data as Array<T>} pagination={resolvedPagination} {...restProps} />;
}
