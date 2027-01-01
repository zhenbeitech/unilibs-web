import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SIDEBAR_BEHAVIOR, type SidebarBehavior } from '@zhenbei/unilibs-web-utils';
import type { MouseEvent } from 'react';
import type { NavMenuNode, NavShellProps } from './contracts';
import { firstLeafPath, findNavModule, resolveActiveModuleKey } from './selection';
import {
  ShellCollapsible,
  ShellCollapsibleContent,
  ShellCollapsibleTrigger,
  ShellDropdownMenu,
  ShellDropdownMenuContent,
  ShellDropdownMenuGroup,
  ShellDropdownMenuLabel,
  ShellDropdownMenuRadioGroup,
  ShellDropdownMenuRadioItem,
  ShellDropdownMenuSeparator,
  ShellDropdownMenuTrigger,
  ShellMobileNavTree,
  ShellNavToggleButton,
  ShellSheet,
  ShellSubmenuFlyout,
  ShellTooltip,
  ShellTooltipProvider,
  collectNavAncestorKeys,
  hasNavSubmenu,
  isNavLinkActive,
} from './shell-primitives';

const DEFAULT_SIDEBAR_BEHAVIOR_STORAGE_KEY = 'unilibs.supabase.sidebarBehavior';
const DEFAULT_FILTER_THRESHOLD = 10;

export interface SupabaseStudioShellProps extends NavShellProps {
  sidebarBehavior?: SidebarBehavior;
  onSidebarBehaviorChange?: (next: SidebarBehavior) => void;
  sidebarBehaviorStorageKey?: string;
  filterThreshold?: number;
  scaffoldSize?: 'default' | 'large' | 'full';
}

function isModifiedClick(event: MouseEvent<HTMLElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function readStoredBehavior(storageKey: string): SidebarBehavior {
  if (typeof window === 'undefined') return DEFAULT_SIDEBAR_BEHAVIOR;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === 'expanded' || raw === 'collapsed' || raw === 'expandable') return raw;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SIDEBAR_BEHAVIOR;
}

function writeStoredBehavior(storageKey: string, behavior: SidebarBehavior): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, behavior);
  } catch {
    // ignore storage errors
  }
}

function countLeaves(nodes: ReadonlyArray<NavMenuNode>): number {
  let count = 0;
  for (const node of nodes) {
    if (node.children?.length) count += countLeaves(node.children);
    else if (node.key) count += 1;
  }
  return count;
}

function filterMenuNodes(nodes: ReadonlyArray<NavMenuNode>, query: string): Array<NavMenuNode> {
  const q = query.trim().toLowerCase();
  if (!q) return [...nodes];
  const result: Array<NavMenuNode> = [];
  for (const node of nodes) {
    const labelMatches = node.label.toLowerCase().includes(q) || (!node.children?.length && node.key.toLowerCase().includes(q));
    if (node.children?.length) {
      if (labelMatches) result.push(node);
      else {
        const filteredChildren = filterMenuNodes(node.children, q);
        if (filteredChildren.length > 0) result.push({ ...node, children: filteredChildren });
      }
    } else if (labelMatches) {
      result.push(node);
    }
  }
  return result;
}

function PanelLeftDashedIcon() {
  return (
    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <rect width='18' height='18' x='3' y='3' rx='2' />
      <path d='M9 14v1' />
      <path d='M9 19v2' />
      <path d='M9 3v2' />
      <path d='M9 9v1' />
    </svg>
  );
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
    <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' className='console-sb-chevron' data-open={open}>
      <path d='m9 18 6-6-6-6' />
    </svg>
  );
}

function SearchMiniIcon() {
  return (
    <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <circle cx='11' cy='11' r='8' />
      <path d='m21 21-4.3-4.3' />
    </svg>
  );
}

function NestedSubTree({
  nodes,
  activeKey,
  onActivate,
  expandedFolders,
  onToggleFolder,
  forceExpand,
}: {
  nodes: ReadonlyArray<NavMenuNode>;
  activeKey?: string;
  onActivate: (key: string) => void;
  expandedFolders: ReadonlySet<string>;
  onToggleFolder: (key: string) => void;
  forceExpand: boolean;
}) {
  return (
    <div className='console-sb-group-items'>
      {nodes.map((node) => {
        if (node.children?.length) {
          const isOpen = forceExpand || expandedFolders.has(node.key);
          return (
            <ShellCollapsible key={node.key} className='console-sb-tree-folder' open={isOpen} onOpenChange={() => onToggleFolder(node.key)}>
              <ShellCollapsibleTrigger className='console-sb-tree-trigger'>
                <ChevronRightIcon open={isOpen} />
                <span className='console-sb-item-text'>{node.label}</span>
              </ShellCollapsibleTrigger>
              <ShellCollapsibleContent className='console-sb-tree-children'>
                <NestedSubTree
                  nodes={node.children}
                  activeKey={activeKey}
                  onActivate={onActivate}
                  expandedFolders={expandedFolders}
                  onToggleFolder={onToggleFolder}
                  forceExpand={forceExpand}
                />
              </ShellCollapsibleContent>
            </ShellCollapsible>
          );
        }

        const active = isNavLinkActive(node.key, activeKey);
        return (
          <a
            key={node.key}
            href={node.key}
            className='console-sb-secondary-item'
            data-active={active}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              if (isModifiedClick(event)) return;
              event.preventDefault();
              onActivate(node.key);
            }}
          >
            <span className='console-sb-item-text'>{node.label}</span>
          </a>
        );
      })}
    </div>
  );
}

export function SupabaseStudioShell({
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
  sidebarBehavior: controlledBehavior,
  onSidebarBehaviorChange,
  sidebarBehaviorStorageKey = DEFAULT_SIDEBAR_BEHAVIOR_STORAGE_KEY,
  filterThreshold = DEFAULT_FILTER_THRESHOLD,
  scaffoldSize = 'default',
}: SupabaseStudioShellProps) {
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const desktop = screenMode === 'desktop';

  const [uncontrolledBehavior, setUncontrolledBehavior] = useState<SidebarBehavior>(() => readStoredBehavior(sidebarBehaviorStorageKey));
  const behavior = controlledBehavior ?? uncontrolledBehavior;
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [focusExpanded, setFocusExpanded] = useState(false);
  const [behaviorMenuOpen, setBehaviorMenuOpen] = useState(false);
  const [openFlyoutKey, setOpenFlyoutKey] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [manualToggleOverrides, setManualToggleOverrides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!collapsed) {
      setOpenFlyoutKey(null);
    }
  }, [collapsed]);

  const setBehavior = useCallback(
    (next: SidebarBehavior) => {
      if (controlledBehavior === undefined) {
        setUncontrolledBehavior(next);
        writeStoredBehavior(sidebarBehaviorStorageKey, next);
      }
      if (next !== 'expandable') {
        setHoverExpanded(false);
        setFocusExpanded(false);
      }
      onSidebarBehaviorChange?.(next);
    },
    [controlledBehavior, onSidebarBehaviorChange, sidebarBehaviorStorageKey],
  );

  const activeModule = useMemo(() => findNavModule(menu, resolveActiveModuleKey(menu, activeKey)), [menu, activeKey]);
  const activeChildren = activeModule?.children ?? [];
  const totalLeaves = useMemo(() => countLeaves(activeChildren), [activeChildren]);
  const hasSecondaryPanel = fallback == null && totalLeaves > 1;
  const showSecondaryPanel = desktop && hasSecondaryPanel && !collapsed;
  const showInlineFilter = totalLeaves >= filterThreshold;

  useEffect(() => {
    setFilterText('');
  }, [activeModule?.key]);

  const activeAncestors = useMemo(() => new Set(collectNavAncestorKeys(activeChildren, activeKey)), [activeChildren, activeKey]);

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

  const filteredChildren = useMemo(
    () => (showInlineFilter && filterText.trim() ? filterMenuNodes(activeChildren, filterText) : activeChildren),
    [activeChildren, filterText, showInlineFilter],
  );

  const secondaryGroups = useMemo(() => {
    const groups: Array<{ id: string; title?: string; items: Array<NavMenuNode> }> = [];
    let looseLeaves: Array<NavMenuNode> = [];
    const flushLoose = () => {
      if (looseLeaves.length > 0) {
        groups.push({ id: `loose-${groups.length}`, items: looseLeaves });
        looseLeaves = [];
      }
    };
    for (const node of filteredChildren) {
      if (node.children?.length) {
        flushLoose();
        groups.push({ id: node.key, title: node.label, items: node.children });
      } else {
        looseLeaves.push(node);
      }
    }
    flushLoose();
    return groups;
  }, [filteredChildren]);

  const isPrimaryOpen =
    behavior === 'expanded' ||
    (behavior === 'expandable' && (hoverExpanded || focusExpanded || behaviorMenuOpen || openFlyoutKey !== null));
  const closeMobile = () => onOverlayOpenChange(false);

  return (
    <ShellTooltipProvider>
      <div className='console-sb-shell' data-slot='supabase-studio-shell' data-sidebar-behavior={behavior}>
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

        <header className='console-sb-topbar' data-slot='shell-topbar'>
          <div className='console-sb-topbar-left'>
            {!desktop ? <ShellNavToggleButton expanded={overlayOpen} onClick={() => onOverlayOpenChange(!overlayOpen)} /> : null}
            {brand}
            {headerSlots?.leading}
            {desktop && hasSecondaryPanel && collapsed ? (
              <ShellTooltip title='展开子菜单' side='bottom'>
                <button type='button' className='console-sb-icon-btn' aria-label='展开子菜单' onClick={() => onCollapsedChange(false)}>
                  <PanelLeftOpenIcon />
                </button>
              </ShellTooltip>
            ) : null}
          </div>
          {headerSlots?.center || breadcrumb ? <div className='console-sb-topbar-center'>{headerSlots?.center ?? breadcrumb}</div> : null}
          <div className='console-sb-topbar-right'>{headerSlots?.trailing}</div>
        </header>

        <div className='console-sb-body'>
          {desktop ? (
            <div className='console-sb-primary-slot' data-sidebar-behavior={behavior}>
              <aside
                className='console-sb-primary'
                data-slot='shell-primary-sidebar'
                aria-label='主业务域导航'
                data-sidebar-behavior={behavior}
                data-sidebar-open={isPrimaryOpen}
                onMouseEnter={() => {
                  if (behavior === 'expandable') setHoverExpanded(true);
                }}
                onMouseLeave={() => {
                  if (behavior === 'expandable') {
                    setHoverExpanded(false);
                    setFocusExpanded(false);
                  }
                }}
                onFocus={(event) => {
                  const target = event.target as HTMLElement | null;
                  if (behavior === 'expandable' && target?.matches?.(':focus-visible')) {
                    setFocusExpanded(true);
                  }
                }}
                onBlur={(event) => {
                  if (behavior === 'expandable' && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setFocusExpanded(false);
                  }
                }}
              >
                <nav className='console-sb-primary-nav'>
                  {fallback ??
                    menu.map((node, index) => {
                      const href = firstLeafPath(node);
                      if (!href) return null;
                      const prevSection = index > 0 ? menu[index - 1]?.section : undefined;
                      const showDivider = index > 0 && Boolean(node.section || prevSection) && node.section !== prevSection;
                      const isActive = node === activeModule;
                      const useFlyout = collapsed && hasNavSubmenu(node);
                      if (useFlyout) {
                        return (
                          <Fragment key={node.key}>
                            {showDivider ? <div className='console-sb-primary-divider' role='separator' /> : null}
                            <ShellSubmenuFlyout
                              title={node.label}
                              nodes={node.children!}
                              activeKey={activeKey}
                              onActivate={(key) => {
                                if (behavior === 'expandable') {
                                  setHoverExpanded(false);
                                  setFocusExpanded(false);
                                }
                                onActivate(key);
                              }}
                              side='right'
                              align='start'
                              sideOffset={8}
                              tooltip={node.label}
                              tooltipSide='right'
                              tooltipDisabled={behavior === 'expandable' || isPrimaryOpen}
                              onOpenChange={(nextOpen) =>
                                setOpenFlyoutKey((prev) => (nextOpen ? node.key : prev === node.key ? null : prev))
                              }
                            >
                              <button
                                type='button'
                                className='console-sb-primary-item'
                                aria-label={node.label}
                                data-active={isActive}
                                aria-current={isActive ? 'location' : undefined}
                              >
                                <span className='console-sb-primary-icon'>{node.icon ?? node.label.slice(0, 1)}</span>
                                <span className='console-sb-item-text'>{node.label}</span>
                              </button>
                            </ShellSubmenuFlyout>
                          </Fragment>
                        );
                      }
                      const link = (
                        <a
                          href={href}
                          className='console-sb-primary-item'
                          aria-label={node.label}
                          data-active={isActive}
                          aria-current={isActive ? 'location' : undefined}
                          onClick={(event) => {
                            if (isModifiedClick(event)) return;
                            event.preventDefault();
                            if (behavior === 'expandable') {
                              setFocusExpanded(false);
                              (event.currentTarget as HTMLElement).blur();
                            }
                            onActivate(href);
                          }}
                        >
                          <span className='console-sb-primary-icon'>{node.icon ?? node.label.slice(0, 1)}</span>
                          <span className='console-sb-item-text'>{node.label}</span>
                        </a>
                      );
                      return (
                        <Fragment key={node.key}>
                          {showDivider ? <div className='console-sb-primary-divider' role='separator' /> : null}
                          <ShellTooltip title={node.label} side='right' disabled={behavior === 'expandable' || isPrimaryOpen}>
                            {link}
                          </ShellTooltip>
                        </Fragment>
                      );
                    })}
                </nav>

                <div className='console-sb-primary-footer'>
                  <ShellDropdownMenu open={behaviorMenuOpen} onOpenChange={setBehaviorMenuOpen}>
                    <ShellDropdownMenuTrigger
                      render={<button type='button' className='console-sb-icon-btn' aria-label='侧栏显示模式' title='侧栏显示模式' />}
                    >
                      <PanelLeftDashedIcon />
                    </ShellDropdownMenuTrigger>
                    <ShellDropdownMenuContent side='top' align='start' sideOffset={8}>
                      <ShellDropdownMenuGroup>
                        <ShellDropdownMenuLabel>侧栏控制</ShellDropdownMenuLabel>
                        <ShellDropdownMenuSeparator />
                        <ShellDropdownMenuRadioGroup
                          value={behavior}
                          onValueChange={(nextValue) => {
                            if (nextValue === 'expanded' || nextValue === 'collapsed' || nextValue === 'expandable') {
                              setBehavior(nextValue);
                            }
                          }}
                        >
                          <ShellDropdownMenuRadioItem value='expanded'>展开</ShellDropdownMenuRadioItem>
                          <ShellDropdownMenuRadioItem value='collapsed'>折叠</ShellDropdownMenuRadioItem>
                          <ShellDropdownMenuRadioItem value='expandable'>悬停展开</ShellDropdownMenuRadioItem>
                        </ShellDropdownMenuRadioGroup>
                      </ShellDropdownMenuGroup>
                    </ShellDropdownMenuContent>
                  </ShellDropdownMenu>
                  {headerSlots?.railFooter}
                </div>
              </aside>
            </div>
          ) : null}

          {showSecondaryPanel && activeModule ? (
            <aside className='console-sb-secondary' data-slot='shell-secondary-sidebar' aria-label={activeModule.label}>
              <div className='console-sb-secondary-head'>
                <span className='console-sb-secondary-title'>{activeModule.label}</span>
                <ShellTooltip title='收起子菜单' side='bottom'>
                  <button type='button' className='console-sb-icon-btn' aria-label='收起子菜单' onClick={() => onCollapsedChange(true)}>
                    <PanelLeftCloseIcon />
                  </button>
                </ShellTooltip>
              </div>

              {showInlineFilter ? (
                <div className='console-sb-filter'>
                  <span className='console-sb-filter-icon'>
                    <SearchMiniIcon />
                  </span>
                  <input
                    type='text'
                    className='console-sb-filter-input'
                    value={filterText}
                    onChange={(event) => setFilterText(event.target.value)}
                    placeholder='筛选菜单...'
                    aria-label='筛选菜单'
                  />
                  {filterText ? (
                    <button type='button' className='console-sb-filter-clear' aria-label='清空菜单筛选' onClick={() => setFilterText('')}>
                      ×
                    </button>
                  ) : null}
                </div>
              ) : null}

              <div className='console-sb-secondary-body'>
                {secondaryGroups.length === 0 ? (
                  <div className='console-sb-empty'>无匹配菜单</div>
                ) : (
                  secondaryGroups.map((group, idx) => (
                    <Fragment key={group.id}>
                      {idx > 0 ? <div className='console-sb-group-divider' role='separator' /> : null}
                      <div className='console-sb-group'>
                        {group.title ? <div className='console-sb-group-title'>{group.title}</div> : null}
                        <NestedSubTree
                          nodes={group.items}
                          activeKey={activeKey}
                          onActivate={onActivate}
                          expandedFolders={expandedFolders}
                          onToggleFolder={handleToggleFolder}
                          forceExpand={Boolean(filterText.trim())}
                        />
                      </div>
                    </Fragment>
                  ))
                )}
              </div>
            </aside>
          ) : null}

          <main className='console-sb-main' data-slot='shell-main'>
            <div className='console-sb-scaffold' data-scaffold-size={scaffoldSize}>
              {headerSlots?.contentTop}
              {content}
            </div>
          </main>
        </div>
      </div>
    </ShellTooltipProvider>
  );
}
