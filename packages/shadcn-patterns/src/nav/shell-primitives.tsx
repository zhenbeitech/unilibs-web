import { Fragment, useEffect, useMemo, useState } from 'react';
import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import type { NavMenuNode } from './contracts';

function isModifiedLinkClick(event: MouseEvent<HTMLElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

export function isNavLinkActive(nodeKey: string, activeKey?: string): boolean {
  if (!activeKey) return false;
  return nodeKey === activeKey || (nodeKey !== '/' && activeKey.startsWith(`${nodeKey}/`));
}

export function collectNavAncestorKeys(nodes: ReadonlyArray<NavMenuNode>, activeKey: string | undefined): Array<string> {
  if (!activeKey) return [];
  for (const node of nodes) {
    if (node.children?.length) {
      const childPath = collectNavAncestorKeys(node.children, activeKey);
      if (childPath.length > 0) return [node.key, ...childPath];
      if (node.key === activeKey) return [node.key];
    } else if (isNavLinkActive(node.key, activeKey)) {
      return [node.key];
    }
  }
  return [];
}

export function hasNavSubmenu(node: NavMenuNode): boolean {
  if (!node.children?.length) return false;
  if (node.children.length === 1 && !node.children[0]!.children?.length && node.children[0]!.label === node.label) {
    return false;
  }
  return true;
}

function mergeBaseClassName<S>(base: string, className?: string | ((state: S) => string | undefined)) {
  if (!className) return base;
  if (typeof className === 'function') {
    return (state: S) => {
      const extra = className(state);
      return extra ? `${base} ${extra}` : base;
    };
  }
  return `${base} ${className}`;
}

function CheckMarkIcon() {
  return (
    <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d='M20 6 9 17l-5-5' />
    </svg>
  );
}

function CloseSheetIcon() {
  return (
    <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <path d='M18 6 6 18' />
      <path d='m6 6 12 12' />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' className='console-sb-chevron' data-open={open}>
      <path d='m9 18 6-6-6-6' />
    </svg>
  );
}

function HamburgerMenuIcon() {
  return (
    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
      <line x1='4' x2='20' y1='6' y2='6' />
      <line x1='4' x2='20' y1='12' y2='12' />
      <line x1='4' x2='20' y1='18' y2='18' />
    </svg>
  );
}

export function ShellTooltipProvider({ delay = 200, children }: { delay?: number; children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider data-slot='shell-tooltip-provider' delay={delay}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export function ShellTooltip({
  title,
  side = 'top',
  sideOffset = 6,
  disabled = false,
  children,
}: {
  title?: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  disabled?: boolean;
  children: ReactElement;
}) {
  if (disabled || !title) return children;
  return (
    <TooltipPrimitive.Root data-slot='shell-tooltip'>
      <TooltipPrimitive.Trigger data-slot='shell-tooltip-trigger' render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={sideOffset} className='console-shell-portal-tooltip'>
          <TooltipPrimitive.Popup data-slot='shell-tooltip-content' className='console-shell-tooltip'>
            {title}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

function FlyoutTree({
  nodes,
  activeKey,
  onSelect,
  depth = 0,
}: {
  nodes: ReadonlyArray<NavMenuNode>;
  activeKey?: string;
  onSelect: (key: string) => void;
  depth?: number;
}) {
  const renderLeaf = (node: NavMenuNode) => {
    const active = isNavLinkActive(node.key, activeKey);
    return (
      <a
        key={node.key}
        href={node.key}
        className='console-shell-flyout-item'
        data-active={active}
        aria-current={active ? 'page' : undefined}
        onClick={(event) => {
          if (isModifiedLinkClick(event)) return;
          event.preventDefault();
          onSelect(node.key);
        }}
      >
        <span className='console-sb-item-text'>{node.label}</span>
      </a>
    );
  };

  if (depth === 0) {
    const groups: Array<{ id: string; title?: string; items: Array<NavMenuNode> }> = [];
    let looseLeaves: Array<NavMenuNode> = [];
    const flushLoose = () => {
      if (looseLeaves.length > 0) {
        groups.push({ id: `loose-${groups.length}`, items: looseLeaves });
        looseLeaves = [];
      }
    };
    for (const node of nodes) {
      if (node.children?.length) {
        flushLoose();
        groups.push({ id: node.key, title: node.label, items: node.children });
      } else {
        looseLeaves.push(node);
      }
    }
    flushLoose();

    return (
      <>
        {groups.map((group, idx) => (
          <Fragment key={group.id}>
            {idx > 0 ? <div className='console-shell-flyout-divider' role='separator' /> : null}
            <div className='console-shell-flyout-group'>
              {group.title ? <div className='console-shell-flyout-group-title'>{group.title}</div> : null}
              <div className='console-shell-flyout-list'>
                {group.title ? <FlyoutTree nodes={group.items} activeKey={activeKey} onSelect={onSelect} depth={depth + 1} /> : group.items.map(renderLeaf)}
              </div>
            </div>
          </Fragment>
        ))}
      </>
    );
  }

  return (
    <>
      {nodes.map((node) => {
        if (node.children?.length) {
          const defaultOpen = collectNavAncestorKeys([node], activeKey).length > 0;
          return (
            <FlyoutCollapsibleGroup key={node.key} node={node} activeKey={activeKey} onSelect={onSelect} depth={depth} defaultOpen={defaultOpen} />
          );
        }
        return renderLeaf(node);
      })}
    </>
  );
}

function FlyoutCollapsibleGroup({
  node,
  activeKey,
  onSelect,
  depth,
  defaultOpen,
}: {
  node: NavMenuNode;
  activeKey?: string;
  onSelect: (key: string) => void;
  depth: number;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <ShellCollapsible open={open} onOpenChange={setOpen}>
      <ShellCollapsibleTrigger className='console-shell-flyout-folder-trigger'>
        <ChevronIcon open={open} />
        <span className='console-sb-item-text'>{node.label}</span>
      </ShellCollapsibleTrigger>
      <ShellCollapsibleContent className='console-shell-flyout-nested'>
        <div className='console-shell-flyout-list'>
          <FlyoutTree nodes={node.children!} activeKey={activeKey} onSelect={onSelect} depth={depth + 1} />
        </div>
      </ShellCollapsibleContent>
    </ShellCollapsible>
  );
}

export function ShellSubmenuFlyout({
  title,
  nodes,
  activeKey,
  onActivate,
  side = 'right',
  align = 'start',
  sideOffset = 8,
  tooltip,
  tooltipSide = 'right',
  tooltipDisabled = false,
  onOpenChange,
  children,
}: {
  title: string;
  nodes: ReadonlyArray<NavMenuNode>;
  activeKey?: string;
  onActivate: (key: string) => void;
  side?: 'right' | 'bottom';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  tooltip?: ReactNode;
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
  tooltipDisabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  const trigger = <PopoverPrimitive.Trigger data-slot='shell-flyout-trigger' render={children} />;

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange} modal={false}>
      <ShellTooltip title={tooltip} side={tooltipSide} disabled={tooltipDisabled || open}>
        {trigger}
      </ShellTooltip>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner side={side} align={align} sideOffset={sideOffset} className='console-shell-portal-popover'>
          <PopoverPrimitive.Popup data-slot='shell-flyout-content' className='console-shell-flyout'>
            <div className='console-shell-flyout-header'>{title}</div>
            <div className='console-shell-flyout-body'>
              <FlyoutTree
                nodes={nodes}
                activeKey={activeKey}
                onSelect={(key) => {
                  handleOpenChange(false);
                  onActivate(key);
                }}
              />
            </div>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export function ShellDropdownMenu({ modal = false, ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot='shell-dropdown-menu' modal={modal} {...props} />;
}

export function ShellDropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot='shell-dropdown-menu-trigger' {...props} />;
}

export function ShellDropdownMenuContent({
  side = 'top',
  align = 'start',
  sideOffset = 6,
  alignOffset = 0,
  className,
  ...props
}: MenuPrimitive.Popup.Props & Pick<MenuPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} className='console-shell-portal-popover'>
        <MenuPrimitive.Popup data-slot='shell-dropdown-menu-content' className={mergeBaseClassName('console-shell-menu', className)} {...props} />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function ShellDropdownMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
  return <MenuPrimitive.Group data-slot='shell-dropdown-menu-group' {...props} />;
}

export function ShellDropdownMenuLabel({ className, ...props }: MenuPrimitive.GroupLabel.Props) {
  return <MenuPrimitive.GroupLabel data-slot='shell-dropdown-menu-label' className={mergeBaseClassName('console-shell-menu-label', className)} {...props} />;
}

export function ShellDropdownMenuSeparator({ className, ...props }: MenuPrimitive.Separator.Props) {
  return <MenuPrimitive.Separator data-slot='shell-dropdown-menu-separator' className={mergeBaseClassName('console-shell-menu-separator', className)} {...props} />;
}

export function ShellDropdownMenuItem({ className, ...props }: MenuPrimitive.Item.Props) {
  return <MenuPrimitive.Item data-slot='shell-dropdown-menu-item' className={mergeBaseClassName('console-shell-menu-item', className)} {...props} />;
}

export function ShellDropdownMenuRadioGroup({ ...props }: MenuPrimitive.RadioGroup.Props) {
  return <MenuPrimitive.RadioGroup data-slot='shell-dropdown-menu-radio-group' {...props} />;
}

export function ShellDropdownMenuRadioItem({ className, children, ...props }: MenuPrimitive.RadioItem.Props) {
  return (
    <MenuPrimitive.RadioItem
      data-slot='shell-dropdown-menu-radio-item'
      className={mergeBaseClassName('console-shell-menu-item console-shell-menu-radio-item', className)}
      {...props}
    >
      <span className='console-shell-menu-indicator' data-slot='shell-dropdown-menu-indicator'>
        <MenuPrimitive.RadioItemIndicator>
          <CheckMarkIcon />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      <span className='console-shell-menu-item-label'>{children}</span>
    </MenuPrimitive.RadioItem>
  );
}

export function ShellSheet({
  open,
  onOpenChange,
  side = 'left',
  title = '导航菜单',
  brand,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: 'left' | 'right';
  title?: string;
  brand?: ReactNode;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root data-slot='shell-sheet' open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop data-slot='shell-sheet-backdrop' className='console-shell-sheet-backdrop' />
        <DialogPrimitive.Popup data-slot='shell-sheet-content' data-side={side} className='console-shell-sheet'>
          <DialogPrimitive.Title className='console-shell-sr-only'>{title}</DialogPrimitive.Title>
          <div className='console-shell-sheet-header' data-slot='shell-sheet-header'>
            <div className='console-shell-sheet-brand'>{brand ?? title}</div>
            <DialogPrimitive.Close
              data-slot='shell-sheet-close'
              render={<button type='button' className='console-sb-icon-btn' aria-label='关闭导航菜单' />}
            >
              <CloseSheetIcon />
            </DialogPrimitive.Close>
          </div>
          <div className='console-shell-sheet-body' data-slot='shell-sheet-body'>
            {children}
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ShellCollapsible({ ...props }: CollapsiblePrimitive.Root.Props) {
  return <CollapsiblePrimitive.Root data-slot='shell-collapsible' {...props} />;
}

export function ShellCollapsibleTrigger({ ...props }: CollapsiblePrimitive.Trigger.Props) {
  return <CollapsiblePrimitive.Trigger data-slot='shell-collapsible-trigger' {...props} />;
}

export function ShellCollapsibleContent({ ...props }: CollapsiblePrimitive.Panel.Props) {
  return <CollapsiblePrimitive.Panel data-slot='shell-collapsible-content' {...props} />;
}

export function ShellNavToggleButton({ onClick, ariaLabel = '切换导航菜单', expanded }: { onClick: () => void; ariaLabel?: string; expanded?: boolean }) {
  return (
    <button type='button' data-slot='shell-nav-toggle' className='console-sb-icon-btn' aria-label={ariaLabel} aria-expanded={expanded} onClick={onClick}>
      <HamburgerMenuIcon />
    </button>
  );
}

function MobileTreeBranch({
  nodes,
  activeKey,
  onActivate,
  expandedKeys,
  onToggle,
}: {
  nodes: ReadonlyArray<NavMenuNode>;
  activeKey?: string;
  onActivate: (key: string) => void;
  expandedKeys: ReadonlySet<string>;
  onToggle: (key: string, nextOpen: boolean) => void;
}) {
  return (
    <div className='console-sb-group-items'>
      {nodes.map((node) => {
        if (node.children?.length) {
          const isOpen = expandedKeys.has(node.key);
          return (
            <ShellCollapsible key={node.key} className='console-sb-tree-folder' open={isOpen} onOpenChange={(nextOpen) => onToggle(node.key, nextOpen)}>
              <ShellCollapsibleTrigger className='console-sb-tree-trigger'>
                <ChevronIcon open={isOpen} />
                {node.icon ? <span className='console-sb-primary-icon'>{node.icon}</span> : null}
                <span className='console-sb-item-text'>{node.label}</span>
              </ShellCollapsibleTrigger>
              <ShellCollapsibleContent className='console-sb-tree-children'>
                <MobileTreeBranch nodes={node.children} activeKey={activeKey} onActivate={onActivate} expandedKeys={expandedKeys} onToggle={onToggle} />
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
              if (isModifiedLinkClick(event)) return;
              event.preventDefault();
              onActivate(node.key);
            }}
          >
            {node.icon ? <span className='console-sb-primary-icon'>{node.icon}</span> : null}
            <span className='console-sb-item-text'>{node.label}</span>
          </a>
        );
      })}
    </div>
  );
}

export function ShellMobileNavTree({ nodes, activeKey, onActivate }: { nodes: ReadonlyArray<NavMenuNode>; activeKey?: string; onActivate: (key: string) => void }) {
  const activeAncestors = useMemo(() => new Set(collectNavAncestorKeys(nodes, activeKey)), [nodes, activeKey]);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeAncestors.size === 0) return;
    setOverrides((prev) => {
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

  const expandedKeys = useMemo(() => {
    const next = new Set<string>(activeAncestors);
    for (const [key, open] of Object.entries(overrides)) {
      if (open) next.add(key);
      else next.delete(key);
    }
    return next;
  }, [activeAncestors, overrides]);

  return (
    <nav className='console-shell-mobile-nav' aria-label='移动导航菜单' data-slot='shell-mobile-nav'>
      <MobileTreeBranch
        nodes={nodes}
        activeKey={activeKey}
        onActivate={onActivate}
        expandedKeys={expandedKeys}
        onToggle={(key, nextOpen) => setOverrides((prev) => ({ ...prev, [key]: nextOpen }))}
      />
    </nav>
  );
}
