/**
 * 分组聚合表：antd Table 树形数据实现（theme.md §五 T3-7）
 *
 * @description
 * 可见性/口碑的「按话题」两张表同构：分组行 = 聚合摘要（浅底加粗），子行 =
 * 明细（常规样式，经展开收起）。分组行喂 `summary` 的键值对各归各列，组名落
 * 在第一列（取 columns[0].dataIndex；无字符串 dataIndex 时落 `name` 字段）。
 * 样式经 onRow 内联注入——不引额外 CSS 文件，浅底引用 antd 填充变量跟随主题。
 */

import { Table } from 'antd';
import type { TableProps } from 'antd';

import { SAMPLED } from './palette';

/** 明细行：键值对按 columns.dataIndex 取列；建议带 `key`，缺省时组件按组内序补。 */
export type MetricRow = Record<string, unknown>;

/** 分组：聚合行（summary 各键落对应列）+ 可选明细子行。 */
export interface MetricGroup {
  key: string;
  name: string;
  /** 分组聚合值：键 = 列 dataIndex，渲染在分组行对应单元格 */
  summary?: Record<string, unknown>;
  /** 明细子行：不传或空数组时分组行不出现展开钮 */
  children?: MetricRow[];
}

export interface GroupedMetricTableProps {
  /** 分组集合（按传入顺序自上而下） */
  groups: MetricGroup[];
  /** antd 列定义（首列展示组名/子行名） */
  columns: TableProps<MetricRow>['columns'];
}

/** 组行标记：挂在平铺后的记录上，与业务字段隔离（__ 前缀防撞） */
const GROUP_FLAG = '__groupRow';

const GROUP_ROW_STYLE = {
  background: `var(--ant-color-fill-tertiary, ${SAMPLED.canvas})`,
  fontWeight: 600,
} as const;

/** 分组聚合表：分组行浅底加粗、子行常规，默认展开全部组。 */
export function GroupedMetricTable({ groups, columns }: GroupedMetricTableProps) {
  const firstColumn = columns?.[0];
  // 组名落第一列；列可能是分组表头（ColumnGroupType 无 dataIndex），此时落 name 字段
  const nameKey = firstColumn && 'dataIndex' in firstColumn && typeof firstColumn.dataIndex === 'string' ? firstColumn.dataIndex : 'name';

  const dataSource: MetricRow[] = groups.map((group) => {
    const children = group.children?.length
      ? group.children.map((row, index) => ({
          ...row,
          key: row.key != null ? String(row.key) : `${group.key}-${index}`,
        }))
      : undefined;

    return {
      ...group.summary,
      [nameKey]: group.name,
      key: group.key,
      [GROUP_FLAG]: true,
      ...(children ? { children } : {}),
    };
  });

  return (
    <Table<MetricRow>
      rowKey='key'
      columns={columns}
      dataSource={dataSource}
      pagination={false}
      expandable={{ defaultExpandAllRows: true }}
      onRow={(record) => (record[GROUP_FLAG] ? { style: { ...GROUP_ROW_STYLE } } : {})}
    />
  );
}
