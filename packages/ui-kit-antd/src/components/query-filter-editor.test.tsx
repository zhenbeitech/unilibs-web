import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { QueryFilterEditor } from './query-filter-editor';
import type { Field, RuleGroupType } from 'react-querybuilder';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须显式清理避免跨测试 DOM 残留
afterEach(cleanup);

const FIELDS: Array<Field> = [{ name: 'name', label: '客户名称', operators: [{ name: 'like', label: '包含' }] }];

const EMPTY: RuleGroupType = { combinator: 'and', rules: [] };

describe('QueryFilterEditor', () => {
  it('switches the top-level combinator via the segmented control', () => {
    const onChange = vi.fn();
    render(<QueryFilterEditor fields={FIELDS} query={EMPTY} onChange={onChange} />);
    fireEvent.click(screen.getByText('任意满足'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ combinator: 'or' }));
  });

  it('appends a placeholder rule via the add button', () => {
    const onChange = vi.fn();
    render(<QueryFilterEditor fields={FIELDS} query={EMPTY} onChange={onChange} />);
    // 按钮内含图标（aria-label="plus"）会并入可访问名，故不按 name 匹配、按业务类名挑出
    const ours = screen.getAllByRole('button').find((button) => button.className.includes('addRuleButton'));
    expect(ours).toBeTruthy();
    fireEvent.click(ours!);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ rules: [expect.objectContaining({ field: '__field__', operator: '__operator__' })] }));
  });

  it('renders column headers in page mode', () => {
    render(<QueryFilterEditor fields={FIELDS} query={EMPTY} onChange={vi.fn()} mode='page' />);
    for (const label of ['筛选字段', '筛选条件', '筛选值']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });
});
