/**
 * GroupedMetricTable 渲染冒烟测试：组行摘要落列、子行默认展开、组行浅底加粗。
 */

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { TableProps } from 'antd';

import { GroupedMetricTable } from './grouped-metric-table';
import type { MetricRow } from './grouped-metric-table';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

const columns: TableProps<MetricRow>['columns'] = [
  { title: '话题', dataIndex: 'name' },
  { title: '可见度', dataIndex: 'visibility' },
  { title: '引用次数', dataIndex: 'citations' },
];

describe('GroupedMetricTable', () => {
  it('分组行渲染组名与 summary 值，子行默认展开；无 children 的组不出现展开钮', () => {
    render(
      <GroupedMetricTable
        columns={columns}
        groups={[
          {
            key: 'topic-category',
            name: '品类认知',
            summary: { visibility: '37%', citations: 12 },
            children: [
              { key: 'p1', name: 'XX 品类怎么选', visibility: '48%', citations: 7 },
              { key: 'p2', name: 'XX 值不值', visibility: '26%', citations: 5 },
            ],
          },
          { key: 'topic-vs', name: '竞品对比', summary: { visibility: '51%', citations: 3 } },
          {
            key: 'topic-decision',
            name: '购买决策',
            children: [{ name: '预算 3000 买什么', visibility: '30%', citations: 2 }],
          },
        ]}
      />,
    );

    // 组行：组名 + summary 落列
    const categoryRow = screen.getByText('品类认知').closest('tr');
    expect(categoryRow).toBeTruthy();
    expect(within(categoryRow as HTMLElement).getByText('37%')).toBeTruthy();
    expect(within(categoryRow as HTMLElement).getByText('12')).toBeTruthy();

    // 子行默认展开可见（含缺 key 自动补号的行）
    expect(screen.getByText('XX 品类怎么选')).toBeTruthy();
    expect(screen.getByText('预算 3000 买什么')).toBeTruthy();

    // 展开钮展开态只出现在有 children 的组行（2 个；叶子子行渲染的是占位图标）
    expect(document.querySelectorAll('.ant-table-row-expand-icon-expanded')).toHaveLength(2);

    // 无分页
    expect(document.querySelector('.ant-pagination')).toBeNull();
  });

  it('分组行浅底加粗（onRow 内联样式），子行不注入组行样式', () => {
    render(
      <GroupedMetricTable
        columns={columns}
        groups={[
          {
            key: 'topic-sentiment',
            name: '口碑',
            summary: { visibility: '42%' },
            children: [{ key: 's1', name: 'XX 测评', visibility: '35%' }],
          },
        ]}
      />,
    );

    const groupRow = screen.getByText('口碑').closest('tr');
    expect(groupRow?.style.background).toBe('var(--ant-color-fill-tertiary, #fafbfc)');
    expect(groupRow?.style.fontWeight).toBe('600');

    const childRow = screen.getByText('XX 测评').closest('tr');
    expect(childRow?.style.background).toBe('');
    expect(childRow?.style.fontWeight).toBe('');
  });
});
