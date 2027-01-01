import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import type { NavMenuNode, NavShellProps } from './contracts';
import {
  ShellCollapsible,
  ShellCollapsibleContent,
  ShellCollapsibleTrigger,
  ShellMobileNavTree,
  ShellNavToggleButton,
  ShellSheet,
  ShellTooltip,
  ShellTooltipProvider,
  collectNavAncestorKeys,
  isNavLinkActive,
} from './shell-primitives';

export interface ClassicSidebarShellProps extends NavShellProps {
  scaffoldSize?: 'default' | 'large' | 'full';
}

interface MenuSectionGroup {
  id: string;
  title?: string;
  items: Array<NavMenuNode>;
}

function isModifiedClick(event: MouseEvent<HTMLElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function groupNodesBySection(nodes: ReadonlyArray<NavMenuNode>): Array<MenuSectionGroup> {
  const groups: Array<MenuSectionGroup> = [];
  for (const node of nodes) {
    const section = node.section?.trim() || undefined;
    const prev = groups[groups.length - 1];
    if (prev && prev.title === section) {
      prev.items.push(node);
    } else {
      groups.push({
        id: section ? `section-${groups.length}-${section}` : `section-${groups.length}`,
        title: section,
        items: [node],
      });
    }
  }
  return groups;
}

function PanelLeftCloseIcon() {
  return (
    <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <rect width='18' height='18' x='3' y='3' rx='2' />
      <path d='M9 3v18' />
      <path d='m16 15-3-3 3-3' />
    </svg>
  );
}

function PanelLeftOpenIcon() {
  return (
    <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <rect width='18' height='18' x='3' y='3' rx='2' />
      <path d='M9 3v18' />
      <path d='m14 9 3 3-3 3' />
    </svg>
  );
}

function ChevronRightIcon({ open }: { open: boolean }) {
  return (
    <svg
      width='13'
      height='13'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.75'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      className='console-classic-chevron'
      data-open={open}
    >
      <path d='m9 18 6-6-6-6' />
    </svg>
  );
}

function ClassicTreeBranch({
  nodes,
  activeKey,
  onActivate,
  expandedFolders,
  onToggleFolder,
  activeAncestors,
  collapsed,
  onExpandAndOpenFolder,
  depth = 0,
}: {
  nodes: ReadonlyArray<NavMenuNode>;
  activeKey?: string;
  onActivate: (key: string) => void;
  expandedFolders: ReadonlySet<string>;
  onToggleFolder: (key: string) => void;
  activeAncestors: ReadonlySet<string>;
  collapsed: boolean;
  onExpandAndOpenFolder: (key: string) => void;
  depth?: number;
}) {
  return (
    <div className='console-classic-list'>
      {nodes.map((node) => {
        if (node.children?.length) {
          const isOpen = !collapsed && expandedFolders.has(node.key);
          const hasActiveChild = activeAncestors.has(node.key);

          if (collapsed && depth === 0) {
            return (
              <ShellTooltip key={node.key} title={node.label} side='right'>
                <button
                  type='button'
                  className='console-classic-item console-classic-folder-btn'
                  aria-label={node.label}
                  data-active={hasActiveChild}
                  onClick={() => onExpandAndOpenFolder(node.key)}
                >
                  <span className='console-classic-icon'>{node.icon ?? node.label.slice(0, 1)}</span>
                </button>
              </ShellTooltip>
            );
          }

          return (
            <ShellCollapsible
              key={node.key}
              className='console-classic-folder'
              open={isOpen}
              onOpenChange={() => onToggleFolder(node.key)}
            >
              <ShellCollapsibleTrigger
                className='console-classic-item console-classic-folder-trigger'
                data-depth={depth}
                data-active-branch={hasActiveChild}
              >
                {depth === 0 && node.icon ? <span className='console-classic-icon'>{node.icon}</span> : null}
                {depth > 0 && node.icon ? <span className='console-classic-icon console-classic-icon-sm'>{node.icon}</span> : null}
                <span className='console-classic-item-text'>{node.label}</span>
                <ChevronRightIcon open={isOpen} />
              </ShellCollapsibleTrigger>
              <ShellCollapsibleContent className='console-classic-tree-children'>
                <ClassicTreeBranch
                  nodes={node.children}
                  activeKey={activeKey}
                  onActivate={onActivate}
                  expandedFolders={expandedFolders}
                  onToggleFolder={onToggleFolder}
                  activeAncestors={activeAncestors}
                  collapsed={false}
                  onExpandAndOpenFolder={onExpandAndOpenFolder}
                  depth={depth + 1}
                />
              </ShellCollapsibleContent>
            </ShellCollapsible>
          );
        }

        const active = isNavLinkActive(node.key, activeKey);
        const link = (
          <a
            key={node.key}
            href={node.key}
            className='console-classic-item console-classic-leaf'
            data-depth={depth}
            data-active={active}
            aria-label={collapsed && depth === 0 ? node.label : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              if (isModifiedClick(event)) return;
              event.preventDefault();
              onActivate(node.key);
            }}
          >
            {node.icon ? (
              <span className={depth === 0 ? 'console-classic-icon' : 'console-classic-icon console-classic-icon-sm'}>{node.icon}</span>
            ) : depth === 0 ? (
              <span className='console-classic-icon'>{node.label.slice(0, 1)}</span>
            ) : null}
            {!(collapsed && depth === 0) ? <span className='console-classic-item-text'>{node.label}</span> : null}
          </a>
        );

        return collapsed && depth === 0 ? (
          <ShellTooltip key={node.key} title={node.label} side='right'>
            {link}
          </ShellTooltip>
        ) : (
          link
        );
      })}
    </div>
  );
}

export function ClassicSidebarShell({
  menu,
  activeKey,
  brand,
  headerSlots,
  responsive,
  onActivate,
  collapsed,
  onCollapsedChange,
  content,
  fallback,
  breadcrumb,
  scaffoldSize = 'default',
}: ClassicSidebarShellProps) {
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const desktop = screenMode === 'desktop';

  const activeAncestors = useMemo(() => new Set(collectNavAncestorKeys(menu, activeKey)), [menu, activeKey]);
  const [manualToggleOverrides, setManualToggleOverrides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeAncestors.size === 0) return;
    setManualToggleOverrides((prev) => {
      let changed = false;
      const next: Record<string, boolean> = {};
      for (const [key, value] of Object.entries(prev)) {
        if (activeAncestors.has(key) && value === false) {
          changed = true;
          continue;
        }
        next[key] = value;
      }
      return changed ? next : prev;
    });
  }, [activeKey, activeAncestors]);

  const expandedFolders = useMemo(() => {
    const next = new Set<string>(activeAncestors);
    for (const [key, isOpen] of Object.entries(manualToggleOverrides)) {
      if (isOpen) next.add(key);
      else next.delete(key);
    }
    return next;
  }, [activeAncestors, manualToggleOverrides]);

  const handleToggleFolder = useCallback(
    (key: string) => {
      setManualToggleOverrides((prev) => {
        const currentlyOpen = prev[key] ?? activeAncestors.has(key);
        return { ...prev, [key]: !currentlyOpen };
      });
    },
    [activeAncestors],
  );

  const handleExpandAndOpenFolder = useCallback(
    (key: string) => {
      onCollapsedChange(false);
      setManualToggleOverrides((prev) => ({ ...prev, [key]: true }));
    },
    [onCollapsedChange],
  );

  const sections = useMemo(() => groupNodesBySection(menu), [menu]);
  const closeMobile = () => onOverlayOpenChange(false);

  return (
    <ShellTooltipProvider>
      <div className='console-classic-shell' data-slot='classic-sidebar-shell' data-sidebar-collapsed={desktop ? collapsed : false}>
        {!desktop ? (
          <ShellSheet open={overlayOpen} onOpenChange={onOverlayOpenChange} side='left' brand={brand} title='导航菜单'>
            {headerSlots?.leading ? <div className='console-sb-mobile-context'>{headerSlots.leading}</div> : null}
            {fallback ?? (
              <ShellMobileNavTree
                nodes={menu}
                activeKey={activeKey}
                onActivate={(key) => {
                  closeMobile();
                  onActivate(key);
                }}
              />
            )}
          </ShellSheet>
        ) : null}

        {desktop ? (
          <aside
            className='console-classic-sidebar'
            data-slot='classic-sidebar'
            data-collapsed={collapsed}
            aria-label='主导航菜单'
          >
            <div className='console-classic-brand' data-collapsed={collapsed}>
              {brand}
            </div>

            <nav className='console-classic-nav' aria-label='分组菜单'>
              {fallback ??
                sections.map((section, idx) => (
                  <Fragment key={section.id}>
                    {idx > 0 ? (
                      collapsed ? (
                        <div className='console-classic-section-divider' role='separator' />
                      ) : null
                    ) : null}
                    <div className='console-classic-section' data-section={section.title ?? undefined}>
                      {!collapsed && section.title ? <div className='console-classic-section-title'>{section.title}</div> : null}
                      <ClassicTreeBranch
                        nodes={section.items}
                        activeKey={activeKey}
                        onActivate={onActivate}
                        expandedFolders={expandedFolders}
                        onToggleFolder={handleToggleFolder}
                        activeAncestors={activeAncestors}
                        collapsed={collapsed}
                        onExpandAndOpenFolder={handleExpandAndOpenFolder}
                      />
                    </div>
                  </Fragment>
                ))}
            </nav>

            <div className='console-classic-footer'>
              <ShellTooltip title={collapsed ? '展开侧边栏' : '收起侧边栏'} side='right'>
                <button
                  type='button'
                  className='console-classic-collapse-btn'
                  aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
                  aria-expanded={!collapsed}
                  onClick={() => onCollapsedChange(!collapsed)}
                >
                  {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
                  {!collapsed ? <span className='console-classic-item-text'>收起菜单</span> : null}
                </button>
              </ShellTooltip>
              {headerSlots?.railFooter}
            </div>
          </aside>
        ) : null}

        <div className='console-classic-workspace'>
          <header className='console-classic-topbar' data-slot='shell-topbar'>
            <div className='console-classic-topbar-left'>
              {!desktop ? <ShellNavToggleButton expanded={overlayOpen} onClick={() => onOverlayOpenChange(!overlayOpen)} /> : null}
              {!desktop ? brand : null}
              {desktop ? headerSlots?.leading : null}
            </div>
            {headerSlots?.center || breadcrumb ? <div className='console-classic-topbar-center'>{headerSlots?.center ?? breadcrumb}</div> : null}
            <div className='console-classic-topbar-right'>{headerSlots?.trailing}</div>
          </header>

          <main className='console-classic-main' data-slot='shell-main'>
            <div className='console-classic-scaffold' data-scaffold-size={scaffoldSize}>
              {headerSlots?.contentTop}
              {content}
            </div>
          </main>
        </div>
      </div>
    </ShellTooltipProvider>
  );
}
