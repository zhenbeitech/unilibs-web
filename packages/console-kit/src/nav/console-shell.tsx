import { NavScrollModeProvider } from '@zhenbei/unilibs-antd-ui';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutRegistry, NavMenuNode, NavShellProps } from './contracts';
import { builtinNavLayouts } from './builtin-nav-layouts';
import { createNavLayoutRegistry, resolveNavLayout } from './registry';
import { firstLeafPath, findNavModule, resolveActiveModuleKey } from './selection';
import { isModifiedClick, NavMenu } from './nav-menu';
import { NavHamburgerButton, NavOverlayDrawer } from './shell-shared';
import { SupabaseStudioShell } from './supabase-studio-shell';

export const modernShells = [
  { mode: 'supabase-studio', label: 'Supabase 工作台' },
  { mode: 'dual-rail', label: '双轨工作台' },
  { mode: 'studio-top', label: '顶栏画布' },
] as const;
export type ModernShellMode = (typeof modernShells)[number]['mode'];
export type ConsoleShellMode = 'kit' | ModernShellMode;
export const defaultNavRegistry = createNavLayoutRegistry(builtinNavLayouts);

export interface ConsoleShellProps extends NavShellProps {
  mode: ConsoleShellMode;
  navLayout?: NavLayoutMode;
  registry?: NavLayoutRegistry;
}

function ContextLinks({ nodes, activeKey, onActivate }: Pick<NavShellProps, 'activeKey' | 'onActivate'> & { nodes: NavMenuNode[] }) {
  return (
    <div className='console-subnav-list'>
      {nodes.map((node) =>
        node.children?.length ? (
          <div className='console-subnav-group' key={node.key}>
            <div className='console-subnav-group-label'>{node.label}</div>
            <ContextLinks nodes={node.children} activeKey={activeKey} onActivate={onActivate} />
          </div>
        ) : (
          <a
            key={node.key}
            href={node.key}
            className='console-subnav-item'
            data-active={activeKey === node.key}
            aria-current={activeKey === node.key ? 'page' : undefined}
            onClick={(event) => {
              if (isModifiedClick(event)) return;
              event.preventDefault();
              onActivate(node.key);
            }}
          >
            {node.icon}
            <span className='console-subnav-item-text'>{node.label}</span>
          </a>
        ),
      )}
    </div>
  );
}

function ModernShell({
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
  theme,
  navRegionsTheme,
  breadcrumb,
  fixedHeader,
  scrollMode = 'page',
}: NavShellProps & { mode: ModernShellMode }) {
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
          return (
            <a
              key={node.key}
              href={href}
              aria-label={node.label}
              title={node.label}
              className={rail ? 'console-rail-btn' : 'console-domain-tab'}
              data-active={node === active}
              aria-current={node === active ? 'location' : undefined}
              onClick={(event) => {
                if (isModifiedClick(event)) return;
                event.preventDefault();
                if (node.children?.length && collapsed) onCollapsedChange(false);
                onActivate(href);
              }}
            >
              {rail ? (
                (node.icon ?? node.label.slice(0, 1))
              ) : (
                <>
                  {node.icon}
                  {node.label}
                </>
              )}
            </a>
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
          <NavHamburgerButton
            screenMode={screenMode}
            collapsed={collapsed}
            overlayOpen={overlayOpen}
            onToggle={() => (desktop ? onCollapsedChange(!collapsed) : onOverlayOpenChange(!overlayOpen))}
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
    <main
      className={rail ? 'console-dual-content ant-layout-content' : 'console-canvas-main ant-layout-content'}
      data-nav-scroll-mode={scrollMode}
    >
      {headerSlots?.contentTop}
      <NavScrollModeProvider value={scrollMode}>{content}</NavScrollModeProvider>
    </main>
  );
  return (
    <>
      {!desktop && (
        <NavOverlayDrawer open={overlayOpen} onClose={close} themeConfig={navRegionsTheme?.sidebar} brand={brand}>
          {fallback ?? (
            <NavMenu
              nodes={menu}
              activeKey={activeKey}
              theme={theme}
              onActivate={(key) => {
                close();
                onActivate(key);
              }}
            />
          )}
        </NavOverlayDrawer>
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
    </>
  );
}

export function DualRailShell(props: NavShellProps) {
  return <ModernShell {...props} mode='dual-rail' />;
}

export function StudioTopShell(props: NavShellProps) {
  return <ModernShell {...props} mode='studio-top' />;
}

export function ConsoleShell({ mode, navLayout = 'classic', registry = defaultNavRegistry, ...props }: ConsoleShellProps) {
  const selected = mode === 'kit' ? resolveNavLayout(registry, navLayout) : undefined;
  const Shell = selected?.Shell ?? (mode === 'supabase-studio' ? SupabaseStudioShell : mode === 'dual-rail' ? DualRailShell : StudioTopShell);
  return (
    <div
      className='console-shell-root'
      data-shell-mode={selected ? 'kit-' + selected.mode : mode}
      data-fixed-sidebar={props.fixSidebar}
      data-screen-mode={props.responsive.screenMode}
    >
      <Shell {...props} />
    </div>
  );
}
