/**
 * EmptyState 渲染冒烟测试：三段渲染、默认插画、插画槽与行动区取舍。
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { EmptyState } from './empty-state';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
});

describe('EmptyState', () => {
  it('渲染默认插画 + 主文案 + 说明 + 行动按钮', () => {
    const { container } = render(<EmptyState title='还没有发稿记录' description='去「内容管理」选一篇内容，再到「媒体列表」选媒体提交发布。' action={<button type='button'>去内容管理</button>} />);

    // 默认插画：收件箱图标挂在软底圆里
    expect(container.querySelector('[data-icon-name="Inbox"]')).toBeTruthy();
    expect(screen.getByText('还没有发稿记录')).toBeTruthy();
    expect(screen.getByText(/去「内容管理」选一篇内容/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '去内容管理' })).toBeTruthy();
  });

  it('illustration 传入时整个插画槽交给调用方（默认图标不再出现）；action 可省', () => {
    const { container, rerender } = render(<EmptyState title='还没有生成过报告' illustration={<div>MY_ILLUSTRATION</div>} />);

    expect(screen.getByText('MY_ILLUSTRATION')).toBeTruthy();
    expect(container.querySelector('[data-icon-name="Inbox"]')).toBeNull();

    rerender(<EmptyState title='还没有生成过报告' />);
    expect(screen.queryByText('MY_ILLUSTRATION')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
