import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from 'antd';

import { QueryFilterDrawer } from './query-filter-drawer';
import type { Field, RuleGroupType, RuleType } from 'react-querybuilder';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须显式清理避免跨测试 DOM 残留
afterEach(cleanup);

const FIELDS: Array<Field> = [
  { name: 'name', label: '客户名称', operators: [{ name: 'like', label: '包含' }] },
  { name: 'stage', label: '跟进阶段', operators: [{ name: 'in', label: '属于' }] },
  { name: 'created_at', label: '创建时间', operators: [{ name: 'between', label: '介于', arity: 'binary' }, { name: 'is_empty', label: '为空', arity: 'unary' }] },
];

function rule(field: string, operator: string, value?: unknown): RuleType {
  return { id: `${field}-${operator}`, field, operator, ...(value === undefined ? {} : { value }) };
}

function group(...rules: Array<RuleType>): RuleGroupType {
  return { id: 'root', combinator: 'and', rules };
}

function renderDrawer(overrides: Partial<Parameters<typeof QueryFilterDrawer>[0]> = {}) {
  const onApply = vi.fn();
  const onClose = vi.fn();
  render(
    <App>
      <QueryFilterDrawer
        open
        fields={FIELDS}
        query={group()}
        onApply={onApply}
        onClose={onClose}
        {...overrides}
      />
    </App>,
  );
  return { onApply, onClose };
}

describe('QueryFilterDrawer', () => {
  it('prefers the applied query over defaultQuery when opening', () => {
    const applied = group(rule('name', 'like', '张'));
    const { onApply } = renderDrawer({ query: applied, defaultQuery: group(rule('name', 'like', ''), rule('stage', 'in', [])) });
    fireEvent.click(screen.getByText('应用筛选'));
    expect(onApply).toHaveBeenCalledWith(group(rule('name', 'like', '张')));
  });

  it('falls back to defaultQuery when the applied query is empty, badge shows draft count', () => {
    renderDrawer({ query: group(), defaultQuery: group(rule('name', 'like', ''), rule('stage', 'in', [])) });
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('clears back to defaultQuery', () => {
    const applied = group(rule('name', 'like', '张'));
    renderDrawer({ query: applied, defaultQuery: group(rule('name', 'like', ''), rule('stage', 'in', [])) });
    fireEvent.click(screen.getByRole('button', { name: '清 空' }));
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('shows no badge for an empty draft', () => {
    renderDrawer({ query: group() });
    expect(screen.queryByText('0')).toBeNull();
  });

  it('blocks apply and warns on a partially filled between', async () => {
    const { onApply } = renderDrawer({ query: group(rule('created_at', 'between', [1, null])) });
    fireEvent.click(screen.getByText('应用筛选'));
    await waitFor(() => expect(screen.getByText('请完整填写「创建时间」的筛选值')).toBeTruthy());
    expect(onApply).not.toHaveBeenCalled();
  });

  it('ignores empty-value rows on apply', () => {
    const { onApply } = renderDrawer({ query: group(rule('name', 'like', '张'), rule('stage', 'in', [])) });
    fireEvent.click(screen.getByText('应用筛选'));
    expect(onApply).toHaveBeenCalledWith(group(rule('name', 'like', '张')));
  });

  it('applies an empty group when every row is empty', () => {
    const { onApply } = renderDrawer({ query: group(), defaultQuery: group(rule('name', 'like', ''), rule('stage', 'in', [])) });
    fireEvent.click(screen.getByText('应用筛选'));
    expect(onApply).toHaveBeenCalledWith(group());
  });

  it('runs the save action through the same validation and stripping', async () => {
    const onSave = vi.fn();
    renderDrawer({
      query: group(rule('name', 'like', '张'), rule('stage', 'in', [])),
      saveAction: { label: '保存为常用筛选', onSave },
    });
    fireEvent.click(screen.getByText('保存为常用筛选'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(group(rule('name', 'like', '张'))));
  });
});

describe('QueryFilterDrawer open-transition semantics', () => {
  it('resets the draft only on a closed-to-open transition', () => {
    const applied = group(rule('name', 'like', '张'));
    const views = render(
      <App>
        <QueryFilterDrawer open={false} fields={FIELDS} query={applied} onApply={vi.fn()} onClose={vi.fn()} />
      </App>,
    );
    views.rerender(
      <App>
        <QueryFilterDrawer open fields={FIELDS} query={applied} onApply={vi.fn()} onClose={vi.fn()} />
      </App>,
    );
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('keeps in-progress edits when baseline props change identity while open', () => {
    const applied = group(rule('name', 'like', '张'));
    const churned = group(rule('name', 'like', '李'));
    const onApply = vi.fn();
    const views = render(
      <App>
        <QueryFilterDrawer open fields={FIELDS} query={applied} defaultQuery={group(rule('stage', 'in', []))} onApply={onApply} onClose={vi.fn()} />
      </App>,
    );
    views.rerender(
      <App>
        <QueryFilterDrawer open fields={FIELDS} query={churned} defaultQuery={group(rule('stage', 'in', ['x']))} onApply={onApply} onClose={vi.fn()} />
      </App>,
    );
    fireEvent.click(screen.getByText('应用筛选'));
    expect(onApply).toHaveBeenCalledWith(group(rule('name', 'like', '张')));
  });
});
