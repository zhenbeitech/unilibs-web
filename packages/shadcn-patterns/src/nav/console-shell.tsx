import type { MouseEvent } from 'react';
import type { ShadcnNavLayoutMode } from '../themes/theme-packs';
import type { NavMenuNode, NavShellProps } from './contracts';
import { firstLeafPath, findNavModule, resolveActiveModuleKey } from './selection';
import {
  ShellCollapsible,
  ShellCollapsibleContent,
  ShellCollapsibleTrigger,
  ShellMobileNavTree,
  ShellNavToggleButton,
  ShellSheet,
  ShellSubmenuFlyout,
  ShellTooltip,
  ShellTooltipProvider,
  hasNavSubmenu,
  isNavLinkActive,
} from './shell-primitives';
import { ClassicSidebarShell } from './classic-sidebar-shell';
import { SupabaseStudioShell, type SupabaseStudioShellProps } from './supabase-studio-shell';

export const modernShells = [
  { mode: 'supabase-studio', label: 'Supabase 工作台' },
  { mode: 'classic-sidebar', label: '经典侧边栏' },
  { mode: 'dual-rail', label: '双轨工作台' },
  { mode: 'studio-top', label: '顶栏画布' },
] as const;

export type ModernShellMode = ShadcnNavLayoutMode;

export interface ConsoleShellProps extends SupabaseStudioShellProps {
  mode: ModernShellMode;
}

function isModifiedClick(event: MouseEvent<HTMLElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function ContextLinks({
  nodes,
  activeKey,
  onActivate,
  depth = 0,
}: Pick<NavShellProps, 'activeKey' | 'onActivate'> & { nodes: Array<NavMenuNode>; depth?: number }) {
  return (
    <div className='console-subnav-list'>
      {nodes.map((node) => {
        if (node.children?.length) {
          if (depth === 0) {
            return (
              <div className='console-subnav-group' key={node.key}>
                <div className='console-subnav-group-label'>{node.label}</div>
                <ContextLinks nodes={node.children} activeKey={activeKey} onActivate={onActivate} depth={depth + 1} />
              </div>
            );
          }

          return (
            <ShellCollapsible key={node.key} defaultOpen className='console-subnav-nested'>
              <ShellCollapsibleTrigger className='console-subnav-group-label console-subnav-nested-trigger'>
                <span>{node.label}</span>
              </ShellCollapsibleTrigger>
              <ShellCollapsibleContent className='console-subnav-nested-children'>
                <ContextLinks nodes={node.children} activeKey={activeKey} onActivate={onActivate} depth={depth + 1} />
              </ShellCollapsibleContent>
            </ShellCollapsible>
          );
        }

        const active = isNavLinkActive(node.key, activeKey);
        return (
          <a
            key={node.key}
            href={node.key}
            className='console-subnav-item'
            data-active={active}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
              if (isModifiedClick(event)) return;
              event.preventDefault();
              onActivate(node.key);
            }}
          >
            {node.icon}
            <span className='console-subnav-item-text'>{node.label}</span>
          </a>
        );
      })}
    </div>
  );
}

function ClassicModernShell({
  mode,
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
  fixedHeader = true,
}: NavShellProps & { mode: Exclude<ModernShellMode, 'supabase-studio' | 'classic-sidebar'> }) {
  const rail = mode === 'dual-rail';
  const { screenMode, overlayOpen, onOverlayOpenChange } = responsive;
  const desktop = screenMode === 'desktop';
  const active = findNavModule(menu, resolveActiveModuleKey(menu, activeKey));
  const showPanel = fallback == null && desktop && !!active?.children?.length && !collapsed;
  const close = () => onOverlayOpenChange(false);

  const modules = (
    <nav className={rail ? 'console-rail-domains' : 'console-domain-bar'} aria-label='主导航'>
      {fallback ??
        menu.map((node) => {
          const href = firstLeafPath(node);
          if (!href) return null;
          const useFlyout = desktop && collapsed && hasNavSubmenu(node);
          const innerContent = rail ? (
            (node.icon ?? node.label.slice(0, 1))
          ) : (
            <>
              {node.icon}
              {node.label}
            </>
          );

          if (useFlyout) {
            return (
              <ShellSubmenuFlyout
                key={node.key}
                title={node.label}
                nodes={node.children!}
                activeKey={activeKey}
                onActivate={onActivate}
                side={rail ? 'right' : 'bottom'}
                align='start'
                sideOffset={rail ? 10 : 6}
                tooltip={rail ? node.label : undefined}
                tooltipSide='right'
                tooltipDisabled={!rail}
              >
                <button
                  type='button'
                  aria-label={node.label}
                  title={rail ? undefined : node.label}
                  className={rail ? 'console-rail-btn' : 'console-domain-tab'}
                  data-active={node === active}
                  aria-current={node === active ? 'location' : undefined}
                >
                  {innerContent}
                </button>
              </ShellSubmenuFlyout>
            );
          }

          const link = (
            <a
              key={node.key}
              href={href}
              aria-label={node.label}
              title={rail ? undefined : node.label}
              className={rail ? 'console-rail-btn' : 'console-domain-tab'}
              data-active={node === active}
              aria-current={node === active ? 'location' : undefined}
              onClick={(event) => {
                if (isModifiedClick(event)) return;
                event.preventDefault();
                onActivate(href);
              }}
            >
              {innerContent}
            </a>
          );

          return rail ? (
            <ShellTooltip key={node.key} title={node.label} side='right'>
              {link}
            </ShellTooltip>
          ) : (
            link
          );
        })}
    </nav>
  );

  const panel = showPanel && (
    <aside className={rail ? 'console-context-panel' : 'console-subnav'} aria-label={active.label}>
      <div className={rail ? 'console-context-panel-head' : 'console-subnav-header'}>
        <div className='console-subnav-title'>{active.label}</div>
      </div>
      <div className={rail ? 'console-context-panel-body' : undefined}>
        <ContextLinks nodes={active.children!} activeKey={activeKey} onActivate={onActivate} />
      </div>
    </aside>
  );

  const row = (
    <div className={rail ? 'console-dual-topbar' : 'console-studio-row1'} style={rail && !fixedHeader ? { position: 'static' } : undefined}>
      <div className='console-studio-left'>
        {!desktop || active?.children?.length ? (
          <ShellNavToggleButton
            expanded={desktop ? !collapsed : overlayOpen}
            onClick={() => (desktop ? onCollapsedChange(!collapsed) : onOverlayOpenChange(!overlayOpen))}
          />
        ) : null}
        {(!desktop || !rail) && brand}
        {headerSlots?.leading}
      </div>
      <div className='console-studio-center'>{headerSlots?.center ?? breadcrumb}</div>
      <div className='console-studio-right'>{headerSlots?.trailing}</div>
    </div>
  );

  const main = (
    <main className={rail ? 'console-dual-content' : 'console-canvas-main'}>
      {headerSlots?.contentTop}
      {content}
    </main>
  );

  return (
    <ShellTooltipProvider>
      {!desktop && (
        <ShellSheet open={overlayOpen} onOpenChange={onOverlayOpenChange} side='left' brand={brand} title='导航菜单'>
          {headerSlots?.leading ? <div className='console-sb-mobile-context'>{headerSlots.leading}</div> : null}
          {fallback ?? (
            <ShellMobileNavTree
              nodes={menu}
              activeKey={activeKey}
              onActivate={(key) => {
                close();
                onActivate(key);
              }}
            />
          )}
        </ShellSheet>
      )}
      {rail ? (
        <div className='console-dual-shell'>
          {desktop && (
            <aside className='console-icon-rail'>
              {brand}
              {modules}
              <div className='console-rail-footer'>{headerSlots?.railFooter}</div>
            </aside>
          )}
          {panel}
          <div className='console-dual-workspace'>
            {row}
            {main}
          </div>
        </div>
      ) : (
        <>
          <header className='console-studio-header' style={fixedHeader ? undefined : { position: 'static' }}>
            {row}
            {desktop && <div className='console-studio-row2'>{modules}</div>}
          </header>
          <div className='console-studio-canvas'>
            <div className='console-canvas-split'>
              {panel}
              {main}
            </div>
          </div>
        </>
      )}
    </ShellTooltipProvider>
  );
}

export function DualRailShell(props: NavShellProps) {
  return <ClassicModernShell {...props} mode='dual-rail' />;
}

export function StudioTopShell(props: NavShellProps) {
  return <ClassicModernShell {...props} mode='studio-top' />;
}

export function ConsoleShell({ mode, ...props }: ConsoleShellProps) {
  return (
    <div className='console-shell-root' data-shell-mode={mode} data-screen-mode={props.responsive.screenMode}>
      {mode === 'supabase-studio' ? (
        <SupabaseStudioShell {...props} />
      ) : mode === 'classic-sidebar' ? (
        <ClassicSidebarShell {...props} />
      ) : mode === 'dual-rail' ? (
        <DualRailShell {...props} />
      ) : (
        <StudioTopShell {...props} />
      )}
    </div>
  );
}
