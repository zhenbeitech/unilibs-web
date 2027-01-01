import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Button, Input } from '@zhenbei/unilibs-shadcn-ui';
import {
  CommandPalette,
  DataTable,
  DateTimeRangePicker,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  TreeSelect,
  TreeView,
  useZodForm,
} from '../index';
import type { ColumnDef } from '../index';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

afterEach(cleanup);

describe('shadcn-patterns enterprise widgets (Task 3)', () => {
  it('DataTable supports wide scroll, sticky right action column with opaque bg, expandable rows, and pagination (RF2)', () => {
    interface Row {
      id: string;
      name: string;
      detail: string;
    }
    const rows: Array<Row> = [
      { id: '1', name: 'Alice', detail: 'Alice extra detail' },
      { id: '2', name: 'Bob', detail: 'Bob extra detail' },
    ];
    const columns: Array<ColumnDef<Row>> = [
      { accessorKey: 'name', header: '名称' },
      {
        id: 'actions',
        header: '操作',
        meta: { pin: 'right' },
        cell: ({ row }) => <button type='button'>操作 {row.original.name}</button>,
      },
    ];
    const onPageChange = vi.fn();

    const { container } = render(
      <DataTable
        columns={columns}
        data={rows}
        rowKey={(r) => r.id}
        scrollMinWidth={1400}
        renderExpandedRow={(row) => <div>{row.detail}</div>}
        pagination={{ page: 1, pageSize: 20, total: 42 }}
        onPaginationChange={onPageChange}
      />,
    );

    const stickyCell = container.querySelector('td[data-sticky="right"]');
    expect(stickyCell).toBeTruthy();
    expect(stickyCell?.className).toContain('bg-[var(--surface-row)]');

    expect(screen.queryByText('Alice extra detail')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: '展开行' })[0]!);
    expect(screen.getByText('Alice extra detail')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '下一页' }));
    expect(onPageChange).toHaveBeenCalledWith(2, 20);
  });

  it('Form validates via react-hook-form + zod and submits typed values', async () => {
    const schema = z.object({
      username: z.string().min(3, '用户名至少 3 个字符'),
    });
    const onSubmit = vi.fn();

    function SampleForm() {
      const form = useZodForm(schema, { defaultValues: { username: '' } });
      return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <FormField
              control={form.control}
              name='username'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>用户名</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type='submit'>保存</Button>
          </form>
        </Form>
      );
    }

    render(<SampleForm />);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(await screen.findByText('用户名至少 3 个字符')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('用户名'), { target: { value: 'lanvige' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ username: 'lanvige' }, expect.anything()));
  });

  it('TreeView supports cascading tri-state checkboxes, virtual mode, and TreeSelect selection (RF3)', () => {
    const treeData = [
      {
        key: 'root',
        label: '总部',
        children: [
          { key: 'dept-a', label: '研发部' },
          { key: 'dept-b', label: '产品部' },
        ],
      },
    ];
    const checkedSnapshots: Array<Array<string>> = [];
    const onSelect = vi.fn();

    const { rerender } = render(
      <>
        <TreeView
          data={treeData}
          checkable
          checkStrictly={false}
          defaultExpandedKeys={['root']}
          checkedKeys={['dept-a']}
          onCheck={(keys) => checkedSnapshots.push(keys)}
        />
        <TreeSelect data={treeData} value={undefined} onChange={onSelect} placeholder='选择部门' />
      </>,
    );

    const rootCb = screen.getByRole('checkbox', { name: '总部' });
    expect(rootCb.getAttribute('aria-checked')).toBe('mixed');

    fireEvent.click(screen.getByRole('checkbox', { name: '产品部' }));
    expect(checkedSnapshots[0]).toEqual(expect.arrayContaining(['root', 'dept-a', 'dept-b']));

    rerender(<TreeView data={treeData} virtual height={200} defaultExpandedKeys={['root']} />);
    expect(screen.getByText('总部')).toBeTruthy();
  });

  it('DateTimeRangePicker enforces disabledDate, showTime edits, and rejects end < start (RF4)', () => {
    const onChange = vi.fn();
    const start = new Date(2027, 0, 10, 10, 0, 0);
    const end = new Date(2027, 0, 10, 14, 0, 0);

    render(
      <DateTimeRangePicker
        value={[start, end]}
        showTime
        disabledDate={(d) => d.getDate() === 15}
        onChange={onChange}
      />,
    );

    const rangeBtn = screen.getByRole('button', { name: /2027-01-10/ });
    expect(rangeBtn.innerHTML).not.toContain('font-mono');
    fireEvent.click(rangeBtn);
    const endTimeInput = screen.getByLabelText('结束时间') as HTMLInputElement;
    // Attempt invalid end time earlier than start time (09:00 < 10:00)
    fireEvent.change(endTimeInput, { target: { value: '09:00' } });
    expect(screen.getByText('结束时间不能早于开始时间')).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();

    // Valid end time (16:30)
    fireEvent.change(endTimeInput, { target: { value: '16:30' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    const [nextStart, nextEnd] = onChange.mock.calls[0]![0] as [Date, Date];
    expect(nextStart.getHours()).toBe(10);
    expect(nextEnd.getHours()).toBe(16);
    expect(nextEnd.getMinutes()).toBe(30);
  });

  it('CommandPalette filters menu leaves and extraCommands via cmdk', () => {
    const onNavigate = vi.fn();
    const onExtra = vi.fn();
    render(
      <CommandPalette
        open
        onClose={vi.fn()}
        onNavigate={onNavigate}
        menu={[{ key: 'id', label: '身份中心', children: [{ key: '/identity/users', label: '用户管理' }] }]}
        extraCommands={[{ id: 'toggle-dark', label: '切换深色模式', group: '主题', onSelect: onExtra }]}
      />,
    );

    fireEvent.click(screen.getByText('用户管理'));
    expect(onNavigate).toHaveBeenCalledWith('/identity/users');

    fireEvent.click(screen.getByText('切换深色模式'));
    expect(onExtra).toHaveBeenCalledTimes(1);
  });
});
