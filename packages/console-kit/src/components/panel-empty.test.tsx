import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PanelEmpty } from './panel-empty';

afterEach(cleanup);

describe('PanelEmpty', () => {
  it('keeps the first-use description separate from an empty query', () => {
    const onClear = vi.fn();
    const { rerender } = render(<PanelEmpty description='暂无成员' />);
    expect(screen.getByText('暂无成员')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<PanelEmpty description='暂无成员' onClear={onClear} filteredDescription='未找到成员' />);
    expect(screen.getByText('未找到成员')).toBeTruthy();
    fireEvent.click(screen.getByText('清空筛选'));
    expect(onClear).toHaveBeenCalledOnce();
  });

  it('offers retry without clearing the active filters after a failure', () => {
    const retry = vi.fn();
    const clear = vi.fn();
    render(<PanelEmpty description='暂无成员' onClear={clear} onRetry={retry} />);
    expect(screen.getByText('列表加载失败')).toBeTruthy();
    expect(screen.queryByText('暂无成员')).toBeNull();
    expect(screen.queryByText('清空筛选')).toBeNull();
    fireEvent.click(screen.getByText(/重\s*试/));
    expect(retry).toHaveBeenCalledWith();
    expect(clear).not.toHaveBeenCalled();
  });
});
