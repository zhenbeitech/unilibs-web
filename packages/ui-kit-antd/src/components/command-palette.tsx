/**
 * 全局命令面板（⌘K / Ctrl+K）—— @zhenbei/unilibs-ui-kit-antd
 *
 * 消费 NavMenuNode 单源导航树 + 宿主注入快捷命令（外观切换、空间切换、高频新建等），
 * 提供键盘全控（↑↓ 选择、Enter 执行、Esc 关闭）与顶栏轻量化触发胶囊。
 */

import { EnterOutlined, SearchOutlined } from '@ant-design/icons';
import { Grid, Input, Modal, Typography, theme as antdTheme } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { InputRef } from 'antd';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import type { NavMenuNode } from '../nav/contracts';

export interface CommandPaletteItem {
  id: string;
  label: string;
  group: string;
  keywords?: ReadonlyArray<string>;
  description?: string;
  icon?: ReactNode;
  shortcut?: string;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  menu?: ReadonlyArray<NavMenuNode>;
  onNavigate?: (path: string) => void;
  extraCommands?: ReadonlyArray<CommandPaletteItem>;
  placeholder?: string;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return target.isContentEditable || target.getAttribute('contenteditable') === 'true';
}

export function useCommandPaletteShortcut(onToggle: () => void): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (isEditableElement(event.target)) {
          return;
        }
        event.preventDefault();
        onToggle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggle]);
}

function flattenMenuCommands(
  nodes: ReadonlyArray<NavMenuNode>,
  onNavigate?: (path: string) => void,
  trail: Array<string> = [],
): Array<CommandPaletteItem> {
  const result: Array<CommandPaletteItem> = [];

  for (const node of nodes) {
    if (node.children?.length) {
      const nextTrail = trail[trail.length - 1] === node.label ? trail : [...trail, node.label];
      result.push(...flattenMenuCommands(node.children, onNavigate, nextTrail));
      continue;
    }

    const parentPath = trail.filter((segment) => segment !== node.label).join(' / ');
    result.push({
      id: `nav:${node.key}`,
      label: node.label,
      group: '页面导航',
      description: parentPath || node.key,
      keywords: [node.key, ...trail],
      icon: node.icon,
      onSelect: () => onNavigate?.(node.key),
    });
  }

  return result;
}

export function CommandPalette({
  open,
  onClose,
  menu = [],
  onNavigate,
  extraCommands = [],
  placeholder = '搜索页面或快捷命令…',
}: CommandPaletteProps) {
  const { token } = antdTheme.useToken();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<InputRef>(null);

  const allItems = useMemo(() => {
    const navItems = flattenMenuCommands(menu, onNavigate);
    return [...extraCommands, ...navItems];
  }, [extraCommands, menu, onNavigate]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems;
    }
    return allItems.filter((item) => {
      const haystack = [item.label, item.group, item.description ?? '', ...(item.keywords ?? [])].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [allItems, query]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, Array<{ item: CommandPaletteItem; flatIndex: number }>>();
    filteredItems.forEach((item, flatIndex) => {
      const bucket = map.get(item.group) ?? [];
      bucket.push({ item, flatIndex });
      map.set(item.group, bucket);
    });
    return Array.from(map.entries());
  }, [filteredItems]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item: CommandPaletteItem) => {
    onClose();
    item.onSelect();
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (filteredItems.length > 0 ? (prev + 1) % filteredItems.length : 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (filteredItems.length > 0 ? (prev - 1 + filteredItems.length) % filteredItems.length : 0));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) {
        executeItem(target);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={560}
      destroyOnHidden
      style={{ top: '14vh' }}
      styles={{ body: { padding: 0 } }}
    >
      <div
        className='flex items-center gap-2 px-4 py-3'
        style={{ borderBottom: `1px solid ${token.colorBorderSecondary}` }}
      >
        <SearchOutlined style={{ color: token.colorTextTertiary, fontSize: 16 }} />
        <Input
          ref={inputRef}
          variant='borderless'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          allowClear
        />
        <kbd
          className='shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium'
          style={{
            background: token.colorFillTertiary,
            color: token.colorTextTertiary,
            border: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          Esc
        </kbd>
      </div>

      <div className='max-h-[360px] overflow-y-auto px-2 py-2'>
        {groupedSections.length === 0 ? (
          <div className='py-10 text-center'>
            <Typography.Text type='secondary'>未找到匹配的页面或命令</Typography.Text>
          </div>
        ) : (
          groupedSections.map(([groupName, entries]) => (
            <div key={groupName} className='mb-2 last:mb-0'>
              <div
                className='px-3 py-1 text-[11px] font-semibold tracking-wider'
                style={{ color: token.colorTextTertiary }}
              >
                {groupName}
              </div>
              <div className='flex flex-col gap-0.5'>
                {entries.map(({ item, flatIndex }) => {
                  const isSelected = flatIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type='button'
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => executeItem(item)}
                      className='flex w-full cursor-pointer items-center justify-between gap-3 border-0 px-3 py-2 text-left transition-colors'
                      style={{
                        borderRadius: token.borderRadius,
                        background: isSelected ? token.colorPrimaryBg : 'transparent',
                        color: isSelected ? token.colorPrimary : token.colorText,
                      }}
                    >
                      <span className='flex min-w-0 items-center gap-2.5'>
                        {item.icon ? <span className='flex shrink-0 items-center text-sm opacity-80'>{item.icon}</span> : null}
                        <span className='truncate text-sm font-medium'>{item.label}</span>
                        {item.description ? (
                          <span className='truncate text-xs' style={{ color: token.colorTextTertiary }}>
                            {item.description}
                          </span>
                        ) : null}
                      </span>
                      <span className='flex shrink-0 items-center gap-1.5'>
                        {item.shortcut ? (
                          <kbd
                            className='rounded px-1.5 py-0.5 text-[11px]'
                            style={{ background: token.colorFillTertiary, color: token.colorTextSecondary }}
                          >
                            {item.shortcut}
                          </kbd>
                        ) : isSelected ? (
                          <EnterOutlined style={{ fontSize: 12, opacity: 0.7 }} />
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <div
        className='flex items-center justify-between px-4 py-2 text-[11px]'
        style={{
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          color: token.colorTextTertiary,
        }}
      >
        <span>↑↓ 选择 · ↵ 打开 · Esc 关闭</span>
        <span>共 {filteredItems.length} 项</span>
      </div>
    </Modal>
  );
}

export interface CommandTriggerProps {
  onClick: () => void;
  placeholder?: string;
}

export function CommandTrigger({ onClick, placeholder = '搜索菜单或命令…' }: CommandTriggerProps) {
  const { token } = antdTheme.useToken();
  const screens = Grid.useBreakpoint();
  const isCompactMobile = screens.md === false;
  const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

  if (isCompactMobile) {
    return (
      <button
        type='button'
        onClick={onClick}
        aria-label='搜索菜单或快捷命令'
        title='搜索菜单或命令'
        className='inline-flex h-8 w-8 cursor-pointer items-center justify-center border transition-colors'
        style={{
          borderRadius: token.borderRadius,
          borderColor: token.colorBorderSecondary,
          background: token.colorFillQuaternary,
          color: token.colorTextSecondary,
        }}
      >
        <SearchOutlined style={{ fontSize: 14, color: token.colorTextSecondary }} />
      </button>
    );
  }

  return (
    <button
      type='button'
      onClick={onClick}
      aria-label='搜索菜单或快捷命令'
      className='inline-flex h-8 cursor-pointer items-center gap-2.5 border px-2.5 text-xs transition-colors'
      style={{
        borderRadius: token.borderRadius,
        borderColor: token.colorBorderSecondary,
        background: token.colorFillQuaternary,
        color: token.colorTextSecondary,
      }}
    >
      <SearchOutlined style={{ fontSize: 13, color: token.colorTextTertiary }} />
      <span className='max-w-[140px] truncate'>{placeholder}</span>
      <kbd
        className='ml-1 rounded px-1.5 py-0.5 font-mono text-[10px] leading-none'
        style={{
          background: token.colorBgContainer,
          border: `1px solid ${token.colorBorderSecondary}`,
          color: token.colorTextTertiary,
        }}
      >
        {isMac ? '⌘K' : 'Ctrl K'}
      </kbd>
    </button>
  );
}
