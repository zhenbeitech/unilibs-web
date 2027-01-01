import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ConfirmProvider,
  DetailPageShell,
  FormDialog,
  FormSheet,
  MetricCard,
  PageContainer,
  PageHeader,
  PageSection,
  SettingsDrawer,
  TableActions,
  TablePage,
  ThemeWorkbench,
  createShadcnThemeProvider,
  getConnectorColor,
  getConnectorIcon,
  tableData,
  tableParamsToStandardQuery,
} from '../index';
import type { ColumnDef } from '../index';

afterEach(cleanup);

describe('shadcn-patterns Supabase Studio patterns & workbench (Task 4)', () => {
  it('PageHeader renders stacked title, muted description, and right actions without card chrome', () => {
    const { container } = render(
      <PageContainer maxWidth='default'>
        <PageHeader
          title='Policies'
          description='Manage Row Level Security policies for your tables'
          actions={<button type='button'>Docs</button>}
        />
      </PageContainer>,
    );

    const heading = screen.getByRole('heading', { name: 'Policies' });
    expect(heading.tagName).toBe('H1');
    expect(screen.getByText('Manage Row Level Security policies for your tables')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Docs' })).toBeTruthy();
    expect(container.querySelector('[data-slot="card"]')).toBeNull();
  });

  it('TablePage composes borderless FilterBar + DataTable + TableActions with confirm & focus restore', async () => {
    interface Row {
      id: string;
      name: string;
    }
    const onDelete = vi.fn();
    const columns: Array<ColumnDef<Row>> = [
      { accessorKey: 'name', header: '名称' },
      {
        id: 'actions',
        header: '操作',
        meta: { pin: 'right' },
        cell: ({ row }) => (
          <TableActions
            primary={[
              { key: 'edit', label: '编辑', onClick: vi.fn() },
            ]}
            items={[
              {
                key: 'delete',
                label: '删除',
                destructive: true,
                confirm: { title: `确认删除 ${row.original.name}？`, description: '此操作不可撤销' },
                onClick: () => onDelete(row.original.id),
              },
            ]}
          />
        ),
      },
    ];

    const { container } = render(
      <ConfirmProvider>
        <TablePage
          header={{ title: '用户管理', description: '管理当前空间的身份与账号' }}
          filters={<input aria-label='搜索用户' placeholder='筛选用户...' />}
          data={tableData([{ id: 'u1', name: 'Alice' }])}
          columns={columns}
          rowKey={(r) => r.id}
        />
      </ConfirmProvider>,
    );

    expect(container.querySelector('[data-slot="table-page"]')?.getAttribute('data-page-container')).toBe('true');

    expect(screen.getByRole('heading', { name: '用户管理' })).toBeTruthy();
    expect(screen.getByLabelText('搜索用户')).toBeTruthy();
    expect(screen.getByText('Alice')).toBeTruthy();

    const trigger = screen.getByRole('button', { name: '更多操作' });
    fireEvent.click(trigger);

    const deleteItem = await screen.findByText('删除');
    fireEvent.click(deleteItem);

    expect(await screen.findByText('确认删除 Alice？')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '确定' }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith('u1'));

    expect(tableParamsToStandardQuery({ page: 2, size: 20 }, { field: 'createdAt', order: 'desc' })).toEqual({
      page: 2,
      size: 20,
      sort: '-created_at',
    });
  });

  it('FormSheet, FormDialog, DetailPageShell, MetricCard, and connector helpers work cleanly', () => {
    const onSubmit = vi.fn();
    const onBack = vi.fn();
    const { container, rerender } = render(
      <DetailPageShell
        title='Alice'
        subtitle='alice@example.com'
        onBack={onBack}
        tabs={[
          {
            key: 'basic',
            label: '基本信息',
            content: (
              <PageSection title='身份资料' description='管理基础属性'>
                <MetricCard label='登录次数' value={42} hint='近 30 天' />
              </PageSection>
            ),
          },
        ]}
      />,
    );

    expect(container.querySelector('[data-slot="detail-page-shell"]')?.getAttribute('data-page-container')).toBe('true');
    expect(container.querySelector('[data-slot="page-section-header"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="page-section-body"]')).toBeTruthy();

    expect(screen.getByText('身份资料')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(onBack).toHaveBeenCalled();

    rerender(
      <PageSection title='无内边距' noPadding>
        <div>内容</div>
      </PageSection>,
    );
    expect(container.querySelector('[data-slot="page-section-body"]')?.getAttribute('data-no-padding')).toBe('true');

    rerender(
      <div>
        <FormSheet open onOpenChange={vi.fn()} title='编辑用户' onSubmit={onSubmit} submitting={false}>
          <input aria-label='用户名' defaultValue='alice' />
        </FormSheet>
        <FormDialog open={false} onOpenChange={vi.fn()} title='创建密钥' onSubmit={vi.fn()}>
          <div />
        </FormDialog>
      </div>,
    );

    expect(screen.getByText('编辑用户')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(onSubmit).toHaveBeenCalled();

    expect(getConnectorColor('wecom')).toBe('#2b6cb0');
    expect(getConnectorIcon('weopen')).toBeTruthy();
  });

  it('SettingsDrawer and ThemeWorkbench switch theme packs, 3 modern shells, and display pack-accurate radius labels', async () => {
    const { ThemeProvider, useThemeContext } = createShadcnThemeProvider({
      storageKey: 'test-workbench-settings',
    });

    function Harness() {
      const theme = useThemeContext();
      return (
        <div>
          <span data-testid='active-pack'>{theme.uiStyle}</span>
          <span data-testid='active-layout'>{theme.navLayout}</span>
          <SettingsDrawer open onOpenChange={vi.fn()} theme={theme} />
          <ThemeWorkbench theme={theme} />
        </div>
      );
    }

    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('active-pack').textContent).toBe('supabase');
    expect(screen.getByTestId('active-layout').textContent).toBe('supabase-studio');
    // Pack-accurate radius labels under Supabase pack (4px / 6px / 10px)
    expect(screen.getAllByText(/4px/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/6px/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/10px/).length).toBeGreaterThan(0);

    // Switch pack to linear & layout to dual-rail
    fireEvent.click(screen.getAllByRole('button', { name: /极简黑白/ })[0]!);
    expect(screen.getByTestId('active-pack').textContent).toBe('linear');

    fireEvent.click(screen.getAllByRole('button', { name: /双轨工作台/ })[0]!);
    expect(screen.getByTestId('active-layout').textContent).toBe('dual-rail');
  });
});
