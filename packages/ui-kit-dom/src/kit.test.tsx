// @vitest-environment jsdom
/** DOM kit：原语映射到 antd，L2 组件经 mock 契约测试已覆盖组合语义；此处验证真实渲染。 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { bindComponents } from '@zhenbei/unilibs-ui-kit-core';
import { createDomKit } from './kit';

describe('ui-kit-dom', () => {
  it('StatusTag 渲染 antd Tag 且文案正确', () => {
    const components = bindComponents(createDomKit());
    render(<components.StatusTag text='待分配' tone='primary' />);
    expect(screen.getByText('待分配')).toBeTruthy();
  });

  it('EmptyState 渲染描述与动作按钮', () => {
    const components = bindComponents(createDomKit());
    render(<components.EmptyState description='暂无数据' action={{ text: '刷新', onClick: () => {} }} />);
    expect(screen.getByText(/暂无数据/)).toBeTruthy();
    expect(screen.getByText(/刷\s*新/)).toBeTruthy(); // antd 双字按钮自动插空格
  });
});
