// @vitest-environment jsdom
/** Platform components render through Ant Design. */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusTag, EmptyState } from './index';

describe('antd-ui', () => {
  it('StatusTag 渲染 antd Tag 且文案正确', () => {
    render(<StatusTag text='待分配' tone='primary' />);
    expect(screen.getByText('待分配')).toBeTruthy();
  });

  it('EmptyState 渲染描述与动作按钮', () => {
    render(<EmptyState title='暂无数据' action={<button type='button'>刷新</button>} />);
    expect(screen.getByText(/暂无数据/)).toBeTruthy();
    expect(screen.getByText(/刷\s*新/)).toBeTruthy();
  });
});
