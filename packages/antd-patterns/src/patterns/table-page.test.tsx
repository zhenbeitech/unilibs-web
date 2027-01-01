// @vitest-environment jsdom
/** TablePage 模式契约：房屋骨架（PageHeader + 筛选行卡片 + 视口填充内容卡）与表格透传（页面配方的基础设施）。 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App, Grid } from 'antd';
import { TableActions, TablePage } from './table-page';
import type { TableColumnsType } from 'antd';

interface Row {
  id: string;
  name: string;
}

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

describe('TablePage', () => {
  const columns: TableColumnsType<Row> = [{ title: '名称', dataIndex: 'name' }];
  const rows = [{ id: '1', name: '落地页A' }];

  it('渲染列数据、工具栏与行操作', () => {
    render(
      <TablePage<Row>
        columns={columns}
        dataSource={rows}
        rowKey='id'
        toolbar={<button type='button'>新建</button>}
        actions={(record) => [<button key='edit'>{`编辑${record.name}`}</button>]}
      />,
    );
    expect(screen.getByText('落地页A')).toBeTruthy();
    expect(screen.getByText('新建')).toBeTruthy();
    expect(screen.getByText('编辑落地页A')).toBeTruthy();
    // scroll.y 固定表头结构下 antd 会渲染隐藏的标题测量节点，断言真实列表头
    expect(screen.getByRole('columnheader', { name: '操作' })).toBeTruthy();
  });

  it('filter 插槽渲染在表格上方（卡片化）', () => {
    render(<TablePage<Row> columns={columns} dataSource={rows} rowKey='id' filter={<div data-testid='filter-chips'>分类筛选</div>} />);
    expect(screen.getByTestId('filter-chips')).toBeTruthy();
    expect(screen.getByText('分类筛选')).toBeTruthy();
  });

  it('手机上采用紧凑分页，同时保留显式的分页样式', () => {
    const breakpoint = vi.spyOn(Grid, 'useBreakpoint').mockReturnValue({ xs: true });
    try {
      const props = { columns, dataSource: rows, rowKey: 'id' };
      const { container, rerender } = render(<TablePage {...props} pagination={{ total: 100 }} />);
      expect(container.querySelector('.ant-pagination-mini')).toBeTruthy();
      rerender(<TablePage {...props} pagination={{ total: 100, size: 'middle' }} />);
      expect(container.querySelector('.ant-pagination-mini')).toBeNull();
    } finally {
      breakpoint.mockRestore();
    }
  });

  it('受控分页透传', () => {
    const { container } = render(<TablePage<Row> columns={columns} dataSource={rows} rowKey='id' pagination={{ current: 2, pageSize: 20, total: 41, showSizeChanger: false }} />);
    expect(container.querySelector('.ant-pagination')).toBeTruthy();
  });

  it('(a) title/subtitle 渲染 PageHeader 文本', () => {
    render(<TablePage<Row> title='用户管理' subtitle='管理企业用户' columns={columns} dataSource={rows} rowKey='id' />);
    expect(screen.getByText('用户管理')).toBeTruthy();
    expect(screen.getByText('管理企业用户')).toBeTruthy();
  });

  it('(b) filter 与 filterToolbar 同行且左右分布', () => {
    render(
      <TablePage<Row>
        columns={columns}
        dataSource={rows}
        rowKey='id'
        filter={<div data-testid='filter-left'>筛选条件</div>}
        filterToolbar={<button type='button'>新建用户</button>}
      />,
    );
    const row = screen.getByTestId('filter-left').closest('.ant-flex-justify-space-between');
    expect(row).toBeTruthy();
    expect(row?.contains(screen.getByText('新建用户'))).toBe(true);
  });

  it('筛选控件和工具栏分别换行，列表与独立卡片使用相同的布局', () => {
    const { container } = render(
      <TablePage<Row>
        columns={columns}
        dataSource={rows}
        rowKey='id'
        filter={<><input aria-label='关键词' /><button>筛选</button></>}
        filterToolbar={<><button>刷新</button><button>新增</button></>}
        tableProps={{ scroll: { x: 1050 } }}
      />,
    );
    const fields = screen.getByLabelText('关键词').parentElement!;
    const actions = screen.getByText('刷新').parentElement!;
    expect(fields.closest('.fill-card.filter-card')).toBeTruthy();
    expect(fields).not.toBe(actions);
    for (const group of [fields, actions]) {
      expect(group.children).toHaveLength(2);
      expect(group.classList.contains('ant-flex-wrap-wrap')).toBe(true);
      expect(group.style.gap).toBe('8px');
    }
    const body = container.querySelector<HTMLElement>('.fill-card .ant-table-body');
    expect(body?.style.maxHeight).toBe('100%');
    expect(body?.querySelector('table')?.style.width).toBe('1050px');
  });

  it('仅工具栏时不保留空筛选列', () => {
    render(<TablePage<Row> columns={columns} dataSource={rows} rowKey='id' filterToolbar={<button>新增</button>} />);
    expect(screen.getByText('新增').closest('.ant-flex-justify-space-between')?.children).toHaveLength(1);
  });

  it('(c) dataSource 空 + empty prop → 用 empty 替代表格渲染', () => {
    const { container } = render(<TablePage<Row> columns={columns} dataSource={[]} rowKey='id' empty={<div data-testid='panel-empty'>暂无会话</div>} />);
    expect(container.querySelector('.ant-table')).toBeNull();
    expect(screen.getByTestId('panel-empty')).toBeTruthy();
    expect(screen.getByText('暂无会话')).toBeTruthy();
  });

  it('(c2) loading 中的空数据不触发 empty 替换（表格照常渲染）', () => {
    const { container } = render(<TablePage<Row> columns={columns} dataSource={[]} rowKey='id' loading empty={<div data-testid='panel-empty'>暂无会话</div>} />);
    expect(container.querySelector('.ant-table')).toBeTruthy();
    expect(screen.queryByTestId('panel-empty')).toBeNull();
  });

  it('(d) tableProps.expandable 透传到 Table', () => {
    render(
      <TablePage<Row>
        columns={columns}
        dataSource={rows}
        rowKey='id'
        tableProps={{
          expandable: {
            expandedRowKeys: ['1'],
            onExpandedRowsChange: () => {},
            expandedRowRender: (record) => `详情-${record.name}`,
          },
        }}
      />,
    );
    expect(screen.getByText('详情-落地页A')).toBeTruthy();
  });

  it('(e) actionsWidth=130 时操作列宽 130', () => {
    const { container } = render(<TablePage<Row> columns={columns} dataSource={rows} rowKey='id' actions={() => <button type='button'>编辑</button>} actionsWidth={130} />);
    const cols = container.querySelectorAll('col');
    const lastCol = cols[cols.length - 1];
    expect(lastCol.getAttribute('style')).toContain('130px');
  });

  it('(f) pagination=false 时 Table 无分页', () => {
    const { container } = render(<TablePage<Row> columns={columns} dataSource={rows} rowKey='id' pagination={false} />);
    expect(container.querySelector('.ant-pagination')).toBeNull();
  });

  it('(g) 缺省分页 pageSize 20 + showTotal 共 N 条', () => {
    const data = Array.from({ length: 25 }, (_, index) => ({ id: String(index), name: `行${index}` }));
    const { container } = render(<TablePage<Row> columns={columns} dataSource={data} rowKey='id' />);
    expect(container.querySelectorAll('.ant-table-tbody tr.ant-table-row')).toHaveLength(20);
    expect(screen.getByText('共 25 条')).toBeTruthy();
  });

  it('(h) TableActions 点击回调携带 record', () => {
    const onClick = vi.fn();
    const record = { id: '9', name: '目标行' };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TableActions<Row> record={record} actions={[{ key: 'edit', label: '编辑', onClick }]} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByText('编辑'));
    expect(onClick).toHaveBeenCalledWith(record);
  });

  it('(i) TableActions 默认 maxCount=2：前 2 项渲染 AntD 按钮，超出收进更多菜单，hidden 项过滤，confirm 走 Popconfirm', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const record = { id: '1', name: 'A' };
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <TableActions<Row>
          record={record}
          actions={[
            { key: 'edit', label: '编辑', onClick: onEdit },
            { key: 'delete', label: '删除', danger: true, confirm: { title: '确认删除？' }, onClick: onDelete },
            { key: 'reset', label: '重置密码', onClick: vi.fn() },
            { key: 'secret', label: '隐藏操作', hidden: true, onClick: vi.fn() },
          ]}
        />
      </QueryClientProvider>,
    );

    expect(container.querySelectorAll('button.ant-btn').length).toBeGreaterThanOrEqual(3); // 编辑 + 删除 + 更多触发器
    expect(screen.queryByText('重置密码')).toBeNull();
    expect(screen.queryByText('隐藏操作')).toBeNull();

    // 带 confirm 的 inline 操作首次点击弹出确认，不直接执行 onDelete
    fireEvent.click(screen.getByText('删除'));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('确认删除？')).toBeTruthy();
  });

  it('(j) TableActions 溢出菜单内带 confirm 的条目经 modal.confirm 确认后才执行 onClick', async () => {
    const onReset = vi.fn();
    const record = { id: '2', name: 'B' };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <App>
          <TableActions<Row>
            record={record}
            maxCount={1}
            actions={[
              { key: 'edit', label: '编辑', onClick: vi.fn() },
              {
                key: 'reset',
                label: '重置密码',
                danger: true,
                confirm: { title: '确认重置密码？', content: '重置后不可恢复', okText: '确认重置', cancelText: '取消' },
                onClick: onReset,
              },
            ]}
          />
        </App>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '更多操作' }));
    fireEvent.click(await screen.findByText('重置密码'));
    expect(onReset).not.toHaveBeenCalled();
    expect(await screen.findByText('重置后不可恢复')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /确\s*认\s*重\s*置/ }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledWith(record);
  });

  it('attaches unilibs-table-actions-more hook and aria-haspopup/expanded with Escape close handling', async () => {
    const record: Row = { id: '3', name: 'Carol' };
    render(
      <App>
        <TableActions<Row>
          record={record}
          maxCount={1}
          actions={[
            { key: 'edit', label: '编辑', onClick: vi.fn() },
            { key: 'delete', label: '删除', onClick: vi.fn() },
          ]}
        />
      </App>,
    );

    const trigger = screen.getByRole('button', { name: '更多操作' });
    expect(trigger.className).toContain('unilibs-table-actions-more');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menuItem = await screen.findByText('删除');
    fireEvent.keyDown(menuItem, { key: 'Escape' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
