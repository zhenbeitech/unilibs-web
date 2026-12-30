/**
 * NavMenu 原语：NavMenuNode 树 → antd inline 菜单（classic 侧栏 / mixed 二级栏 /
 * rail 次级栏 / workspace 侧栏共用；rail 只自绘图标轨不重写菜单 DOM）。
 *
 * 锚点契约（2026-09-24 设计 §3.3，叶子交互不回归的硬保证）：带路由叶子渲染真锚点
 * `<a href={叶子 key}>`——SPA 导航经 antd Menu onClick 回调 onActivate；修饰键点击
 * （中键/⌘-点击新开标签）与悬停状态栏 URL 预览交还浏览器原生行为（对齐现状
 * menu-tree 用 TanStack `<Link>` 包 label 的行为；库不 import TanStack Router）。
 */

import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'antd';
import { getOpenKeys } from '@zhenbei/unilibs-web-utils';
import type { MouseEvent, ReactNode } from 'react';
import type { MenuProps } from 'antd';
import type { NavMenuNode } from './contracts';

function areStringListsEqual(previous: Array<string>, next: Array<string>) {
  return previous.length === next.length && previous.every((key, index) => key === next[index]);
}

/** 修饰键点击 = 浏览器原生行为（新开标签等），SPA 导航回调不得拦截 */
export function isModifiedClick(event: MouseEvent<HTMLElement>) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/**
 * openKeys 派生 + 会话内合并（通用规则 4）：初始由选中叶派生（utils getOpenKeys），
 * 用户手点展开合并进本地 state；不入 localStorage、不入跨模式 store。
 */
export function useNavOpenKeys(nodes: Array<NavMenuNode>, activeKey?: string, enabled = true) {
  const [openKeys, setOpenKeys] = useState<Array<string>>([]);

  useEffect(() => {
    if (!enabled || !activeKey || nodes.length === 0) {
      return;
    }

    const derived = getOpenKeys(nodes, activeKey);
    if (derived.length === 0) {
      return;
    }

    setOpenKeys((previous) => {
      const next = Array.from(new Set([...previous, ...derived]));
      return areStringListsEqual(previous, next) ? previous : next;
    });
  }, [activeKey, enabled, nodes]);

  const onOpenChange: MenuProps['onOpenChange'] = (keys) => {
    const next = keys.map(String);
    setOpenKeys((previous) => (areStringListsEqual(previous, next) ? previous : next));
  };

  return { openKeys, onOpenChange };
}

/**
 * 真锚点（叶子/模块入口共用）：href 供浏览器原生行为（悬停预览/修饰键新开标签），
 * 普通点击 preventDefault 后交由 antd Menu onClick 统一走 onActivate。
 */
export function NavAnchor({ href, children }: { href: string; children: ReactNode }) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isModifiedClick(event)) {
      event.preventDefault();
    }
  };

  return (
    <a href={href} onClick={handleClick}>
      {children}
    </a>
  );
}

function buildSingleNodeItem(node: NavMenuNode): NonNullable<MenuProps['items']>[number] {
  if (node.children?.length) {
    return {
      key: node.key,
      icon: node.icon,
      label: node.label,
      children: buildNavMenuItems(node.children, false),
    };
  }

  return {
    key: node.key,
    icon: node.icon,
    label: <NavAnchor href={node.key}>{node.label}</NavAnchor>,
  };
}

function buildNavMenuItems(nodes: Array<NavMenuNode>, enableSections: boolean): MenuProps['items'] {
  if (!enableSections || !nodes.some((node) => Boolean(node.section))) {
    return nodes.map(buildSingleNodeItem);
  }

  const grouped: NonNullable<MenuProps['items']> = [];
  let currentSection: string | undefined;
  let bucket: Array<NavMenuNode> = [];
  let groupIndex = 0;

  const flush = () => {
    if (bucket.length === 0) return;
    if (currentSection) {
      grouped.push({
        type: 'group',
        key: `section-${groupIndex++}-${currentSection}`,
        label: currentSection,
        children: bucket.map(buildSingleNodeItem),
      });
    } else {
      grouped.push(...bucket.map(buildSingleNodeItem));
    }
    bucket = [];
  };

  for (const node of nodes) {
    if (node.section !== currentSection) {
      flush();
      currentSection = node.section;
    }
    bucket.push(node);
  }
  flush();

  return grouped;
}

export interface NavMenuProps {
  nodes: Array<NavMenuNode>;
  activeKey?: string;
  onActivate(key: string): void;
  theme?: 'light' | 'dark';
  /** inline=侧栏树（可折叠）；horizontal=顶/top 次行横向菜单（分组 popup submenu） */
  mode?: 'inline' | 'horizontal';
  collapsed?: boolean;
  /** 折叠弹出态/静态分区无需预展开时关掉派生合并 */
  deriveOpenKeys?: boolean;
}

export function NavMenu({ nodes, activeKey, onActivate, theme = 'light', mode = 'inline', collapsed = false, deriveOpenKeys = true }: NavMenuProps) {
  const isInline = mode === 'inline';
  const { openKeys, onOpenChange } = useNavOpenKeys(nodes, activeKey, isInline && deriveOpenKeys && !collapsed);
  const items = useMemo(() => buildNavMenuItems(nodes, isInline && !collapsed), [nodes, isInline, collapsed]);

  const handleItemClick: MenuProps['onClick'] = ({ key, domEvent }) => {
    if (domEvent && isModifiedClick(domEvent as MouseEvent<HTMLElement>)) {
      return;
    }
    onActivate(String(key));
  };

  return (
    <Menu
      mode={mode}
      /* antd 6 用 'inlineCollapsed' in props 判定告警：horizontal 模式下属性键必须缺席，置 undefined 不够 */
      {...(isInline ? { inlineCollapsed: collapsed } : {})}
      theme={theme}
      items={items}
      selectedKeys={activeKey ? [activeKey] : []}
      openKeys={isInline && !collapsed ? openKeys : undefined}
      onOpenChange={isInline ? onOpenChange : undefined}
      onClick={handleItemClick}
      style={{ background: 'transparent', borderInlineEnd: 0, borderBottom: isInline ? undefined : 'none' }}
    />
  );
}
