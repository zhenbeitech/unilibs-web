import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { NavMenuNode } from '../nav/contracts';
import { CommandPalette, CommandTrigger, useCommandPaletteShortcut } from './command-palette';

afterEach(cleanup);

const SAMPLE_MENU: Array<NavMenuNode> = [
  {
    key: 'm-identity',
    label: '身份中心',
    children: [
      {
        key: 'g-identity',
        label: '身份中心',
        children: [
          { key: '/identity/users', label: '用户管理' },
          { key: '/identity/groups', label: '用户组' },
        ],
      },
    ],
  },
  {
    key: 'm-dashboard',
    label: '仪表盘',
    children: [{ key: '/', label: '仪表盘' }],
  },
];

describe('CommandPalette', () => {
  it('flattens menu nodes with group paths, filters by query, and navigates on Enter or click', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    const onThemeToggle = vi.fn();

    render(
      <CommandPalette
        open
        onClose={onClose}
        menu={SAMPLE_MENU}
        onNavigate={onNavigate}
        extraCommands={[
          {
            id: 'toggle-dark',
            label: '切换深色模式',
            group: '外观设置',
            keywords: ['dark', 'theme'],
            onSelect: onThemeToggle,
          },
        ]}
      />,
    );

    const input = screen.getByPlaceholderText('搜索页面或快捷命令…');
    expect(screen.getByText('用户管理')).toBeTruthy();
    expect(screen.getByText('切换深色模式')).toBeTruthy();

    fireEvent.change(input, { target: { value: '用户组' } });
    expect(screen.getByText('用户组')).toBeTruthy();
    expect(screen.queryByText('仪表盘')).toBeNull();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('/identity/groups');
    expect(onClose).toHaveBeenCalled();
  });

  it('invokes extraCommands when selected and supports keyword matching', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <CommandPalette
        open
        onClose={onClose}
        menu={SAMPLE_MENU}
        extraCommands={[
          {
            id: 'theme-studio',
            label: '打开主题工作台',
            group: '外观设置',
            keywords: ['theme', 'studio'],
            onSelect,
          },
        ]}
      />,
    );

    const input = screen.getByPlaceholderText('搜索页面或快捷命令…');
    fireEvent.change(input, { target: { value: 'studio' } });
    fireEvent.click(screen.getByText('打开主题工作台'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('useCommandPaletteShortcut', () => {
  it('toggles on Cmd/Ctrl+K outside editable fields, ignores inputs/textareas/contenteditable', () => {
    const onToggle = vi.fn();
    function Harness() {
      useCommandPaletteShortcut(onToggle);
      return (
        <div>
          <input aria-label='plain-input' />
          <textarea aria-label='plain-textarea' />
          <div aria-label='editable-div' contentEditable suppressContentEditableWarning />
        </div>
      );
    }

    render(<Harness />);

    fireEvent.keyDown(document.body, { key: 'k', metaKey: true });
    expect(onToggle).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });
    expect(onToggle).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(screen.getByLabelText('plain-input'), { key: 'k', metaKey: true });
    fireEvent.keyDown(screen.getByLabelText('plain-textarea'), { key: 'k', ctrlKey: true });
    fireEvent.keyDown(screen.getByLabelText('editable-div'), { key: 'k', metaKey: true });
    expect(onToggle).toHaveBeenCalledTimes(2);
  });
});

describe('CommandTrigger', () => {
  it('renders accessible trigger button with keyboard hint', () => {
    const onClick = vi.fn();
    render(<CommandTrigger onClick={onClick} />);
    const btn = screen.getByRole('button', { name: /搜索/ });
    expect(btn).toBeTruthy();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
