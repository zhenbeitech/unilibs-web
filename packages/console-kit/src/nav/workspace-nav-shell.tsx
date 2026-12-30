/**
 * WorkspaceNavShell —— 可隐藏工作区侧栏 + 命令面板（2026-09-24 设计 §5.5）。
 * 单一侧栏 = classic 树的模块分区版（模块作 section 标题 + 组内叶，section 标题
 * 为模块入口真锚点），支持整体隐藏（collapsed 语义=隐藏；隐藏后汉堡唤回；宿主接
 * perMode.workspace.hidden 持久化）；v1 固定 208px 不做拖宽/重排。
 * 命令面板与隐藏能力同批交付（无兜底不放开隐藏）：Cmd/Ctrl+K 或顶栏按钮唤起，
 * antd Modal + flattenNavLeaves 索引同一棵过滤后树——天然不含未启用渠道；
 * 上下键 + 回车 onActivate(key)，Esc 关闭；高亮匹配子串，不做拼音检索。
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Empty, Input, Layout, Modal, Typography, theme as antdTheme } from 'antd';
import { SearchIcon } from '@zhenbei/unilibs-icons';
import { getInlineSidebarWidth, isOverlaySidebarEnabled } from '@zhenbei/unilibs-web-utils';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import type { NavMenuNode, NavShellProps } from './contracts';
import { isModifiedClick } from './nav-menu';
import { flattenNavLeaves } from './selection';
import {
  NAV_HEADER_HEIGHT,
  NavHeaderBar,
  NavHamburgerButton,
  NavOverlayDrawer,
  NavSectionedTree,
  NavSidebarRegion,
  NavSidebarSurface,
  navContentInnerStyle,
  navContentLayoutStyle,
} from './shell-shared';
import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';

const { Content, Sider } = Layout;

export function WorkspaceNavShell(props: NavShellProps) {
  const {
    menu,
    brand,
    activeKey,
    onActivate,
    collapsed,
    onCollapsedChange,
    theme,
    fixedHeader,
    fixSidebar,
    scrollMode = 'viewport',
    navRegionsTheme,
    fallback,
    headerSlots,
    breadcrumb,
    responsive,
    content,
  } = props;
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const { token } = antdTheme.useToken();

  const isDesktop = screenMode === 'desktop';
  const overlayEnabled = isOverlaySidebarEnabled(screenMode);
  const hidden = collapsed; // 受控：整体隐藏（宿主 perMode.workspace.hidden）
  const siderWidth = getInlineSidebarWidth(screenMode, false);

  const [paletteOpen, setPaletteOpen] = useState(false);

  const activate = (key: string) => {
    onActivate(key);
    if (!isDesktop) {
      onOverlayOpenChange(false);
    }
  };

  const toggleNav = () => {
    if (isDesktop) {
      onCollapsedChange(!hidden); // 隐藏后汉堡唤回
    } else {
      onOverlayOpenChange(!overlayOpen);
    }
  };

  // Cmd/Ctrl+K 全局唤起（shell 挂载期间；随 shell 重挂载自动清理）
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setPaletteOpen((previous) => !previous);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const menuReady = !fallback && menu.length > 0;

  return (
    <Layout style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      {overlayEnabled && (
        <NavOverlayDrawer
          open={overlayOpen}
          onClose={() => onOverlayOpenChange(false)}
          themeConfig={navRegionsTheme?.sidebar}
          brand={brand}
        >
          {fallback ?? <NavSectionedTree menu={menu} activeKey={activeKey} onActivate={activate} theme={theme} />}
        </NavOverlayDrawer>
      )}

      {isDesktop && !hidden && (
        <NavSidebarRegion themeConfig={navRegionsTheme?.sidebar}>
          <Sider
            width={siderWidth}
            theme={theme}
            trigger={null}
            style={{
              position: fixSidebar ? 'fixed' : 'sticky',
              left: 0,
              top: 0,
              bottom: 0,
              height: '100vh',
              overflow: 'auto',
              flexShrink: 0,
            }}
          >
            <NavSidebarSurface brand={brand}>
              {fallback ?? <NavSectionedTree menu={menu} activeKey={activeKey} onActivate={activate} theme={theme} />}
            </NavSidebarSurface>
          </Sider>
        </NavSidebarRegion>
      )}

      <Layout
        style={{
          marginLeft: isDesktop && !hidden ? siderWidth : 0,
          ...navContentLayoutStyle(scrollMode),
        }}
      >
        <NavHeaderBar
          screenMode={screenMode}
          fixedHeader={fixedHeader}
          height={NAV_HEADER_HEIGHT}
          hamburger={<NavHamburgerButton screenMode={screenMode} collapsed={hidden} overlayOpen={overlayOpen} onToggle={toggleNav} />}
          leading={headerSlots?.leading}
          center={headerSlots?.center ?? breadcrumb}
          trailing={
            <>
              {menuReady && (
                <Button
                  type='text'
                  icon={<SearchIcon />}
                  onClick={() => setPaletteOpen(true)}
                  title='命令面板 (Ctrl+K)'
                  aria-label='打开命令面板'
                />
              )}
              {headerSlots?.trailing}
            </>
          }
        />
        <Content data-nav-scroll-mode={scrollMode} style={navContentInnerStyle(screenMode, scrollMode)}>
          <NavScrollModeProvider value={scrollMode}>{content}</NavScrollModeProvider>
        </Content>
      </Layout>

      {menuReady && (
        <NavCommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          menu={menu}
          onActivate={(key) => {
            activate(key);
            setPaletteOpen(false);
          }}
        />
      )}
    </Layout>
  );
}

interface NavCommandPaletteProps {
  open: boolean;
  onClose(): void;
  menu: Array<NavMenuNode>;
  onActivate(key: string): void;
}

/** 命令面板：antd Modal + Input + 扁平列表（100+ 叶直接渲染可承受；不引第三方库） */
export function NavCommandPalette({ open, onClose, menu, onActivate }: NavCommandPaletteProps) {
  const { token } = antdTheme.useToken();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRowRef = useRef<HTMLAnchorElement | null>(null);

  // 索引 = 同一棵过滤后树的叶子（flattenNavLeaves），未启用渠道天然零泄漏
  const leaves = useMemo(() => flattenNavLeaves(menu), [menu]);
  const trailByKey = useMemo(() => {
    const trail = new Map<string, string[]>();
    const walk = (nodes: Array<NavMenuNode>, ancestors: Array<string>) => {
      for (const node of nodes) {
        if (!node.children?.length) {
          trail.set(node.key, ancestors);
          continue;
        }
        walk(node.children, [...ancestors, node.label]);
      }
    };
    walk(menu, []);
    return trail;
  }, [menu]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) {
      return leaves;
    }
    return leaves.filter((leaf) => leaf.label.toLowerCase().includes(keyword) || leaf.key.toLowerCase().includes(keyword));
  }, [leaves, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filtered.length]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filtered.length]);

  const activateLeaf = (leaf: NavMenuNode) => {
    onActivate(leaf.key);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((previous) => (filtered.length === 0 ? 0 : (previous + 1) % filtered.length));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((previous) => (filtered.length === 0 ? 0 : (previous - 1 + filtered.length) % filtered.length));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const leaf = filtered[activeIndex];
      if (leaf) {
        activateLeaf(leaf);
      }
    }
    // Esc 由 Modal onCancel 默认行为关闭
  };

  const keyword = query.trim().toLowerCase();

  return (
    <Modal
      title='命令面板'
      open={open}
      onCancel={onClose}
      footer={null}
      width={520}
      styles={{ body: { paddingInline: 16, paddingBlock: 12 } }}
    >
      <Input
        placeholder='搜索菜单…'
        aria-label='搜索菜单'
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleInputKeyDown}
        allowClear
      />
      <div style={{ marginTop: 12, maxHeight: 360, overflow: 'auto' }}>
        {filtered.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description='没有匹配的菜单' />
        ) : (
          filtered.map((leaf, index) => (
            <PaletteRow
              key={leaf.key}
              leaf={leaf}
              trail={trailByKey.get(leaf.key) ?? []}
              keyword={keyword}
              active={index === activeIndex}
              activeBg={token.colorBgTextHover}
              refSetter={(node) => {
                if (index === activeIndex) {
                  activeRowRef.current = node;
                }
              }}
              onHover={() => setActiveIndex(index)}
              onActivate={activateLeaf}
            />
          ))
        )}
      </div>
    </Modal>
  );
}

interface PaletteRowProps {
  leaf: NavMenuNode;
  trail: Array<string>;
  keyword: string;
  active: boolean;
  activeBg: string;
  refSetter(node: HTMLAnchorElement | null): void;
  onHover(): void;
  onActivate(leaf: NavMenuNode): void;
}

/** 面板行仍是真锚点（§3.3：任何模式的叶子禁止渲染成无 href 的纯按钮） */
function PaletteRow({ leaf, trail, keyword, active, activeBg, refSetter, onHover, onActivate }: PaletteRowProps) {
  const { token } = antdTheme.useToken();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isModifiedClick(event)) {
      return; // 修饰键交还浏览器（新标签打开）
    }
    event.preventDefault();
    onActivate(leaf);
  };

  const rowStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '6px 10px',
    borderRadius: token.borderRadius,
    background: active ? activeBg : 'transparent',
    color: token.colorText,
    cursor: 'pointer',
  };

  return (
    <a ref={refSetter} href={leaf.key} onClick={handleClick} onMouseEnter={onHover} style={rowStyle}>
      <span>{highlightSubstring(leaf.label, keyword, token.colorPrimary)}</span>
      {trail.length > 0 && (
        <Typography.Text type='secondary' style={{ fontSize: token.fontSizeSM, flex: 'none' }}>
          {trail.join(' › ')}
        </Typography.Text>
      )}
    </a>
  );
}

/** 高亮匹配子串（大小写不敏感；空关键词原样返回） */
function highlightSubstring(label: string, keyword: string, highlightColor: string) {
  if (!keyword) {
    return label;
  }

  const index = label.toLowerCase().indexOf(keyword);
  if (index < 0) {
    return label;
  }

  return (
    <>
      {label.slice(0, index)}
      <span style={{ color: highlightColor, fontWeight: 600 }}>{label.slice(index, index + keyword.length)}</span>
      {label.slice(index + keyword.length)}
    </>
  );
}
