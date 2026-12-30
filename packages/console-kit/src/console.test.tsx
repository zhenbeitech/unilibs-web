import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from './index';

afterEach(cleanup);

describe('console public API', () => {
  it.each(['dual-rail', 'studio-top'] as const)('renders host slots and nested links in %s', (mode) => {
    expect(api.ConsoleShell).toBeDefined();
    const onActivate = vi.fn();
    render(
      <api.ConsoleShell
        mode={mode}
        menu={[
          {
            key: 'group',
            label: 'Group',
            children: [
              { key: '/one', label: 'One' },
              { key: 'child', label: 'Child', children: [{ key: '/two', label: 'Two' }] },
            ],
          },
        ]}
        activeKey='/one'
        onActivate={onActivate}
        collapsed={false}
        onCollapsedChange={vi.fn()}
        theme='light'
        fixedHeader
        fixSidebar
        brand='Brand'
        headerSlots={{ trailing: 'Account' }}
        responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
        content={<div>Outlet</div>}
      />,
    );
    for (const label of ['Brand', 'Account', 'Outlet']) expect(screen.getByText(label)).toBeTruthy();
    fireEvent.click(screen.getByText('Two'));
    expect(onActivate).toHaveBeenCalledWith('/two');
  });

  it('uses one preference store for live previews, import and navigation', () => {
    expect(api.ThemeWorkbench).toBeDefined();
    const preferences = api.createConsolePreferences({
      storageKey: 'workbench-test',
      defaults: api.createDefaultSettings('#1677ff'),
      allowedPackIds: api.BUILTIN_THEME_PACKS.map((pack) => pack.id),
      shellModes: ['kit', 'dual-rail', 'studio-top'] as const,
      defaultShellMode: 'kit',
    });
    preferences.reset();
    render(<api.ThemeWorkbench preferences={preferences} />);
    const json = screen.getByRole('textbox', { name: 'JSON' }) as HTMLTextAreaElement;
    const initial = json.value;
    fireEvent.click(screen.getByRole('button', { name: '双轨工作台' }));
    expect(preferences.getSnapshot().layout.shellMode).toBe('dual-rail');
    expect(JSON.parse(json.value).layout.shellMode).toBe('dual-rail');
    fireEvent.change(json, { target: { value: '{' } });
    fireEvent.click(screen.getByRole('button', { name: '导入' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(preferences.getSnapshot().layout.shellMode).toBe('dual-rail');
    fireEvent.change(json, { target: { value: initial } });
    fireEvent.click(screen.getByRole('button', { name: '导入' }));
    expect(preferences.getSnapshot().layout.shellMode).toBe('kit');
  });
});

it('limits both galleries to the layouts and theme packs accepted by the store', () => {
  const preferences = api.createConsolePreferences({
    storageKey: 'limited',
    defaults: api.createDefaultSettings('#123456'),
    shellModes: ['kit'] as const,
    defaultShellMode: 'kit',
    allowedPackIds: ['classic'],
    allowedNavLayouts: ['classic'],
  });
  render(<api.ThemeWorkbench preferences={preferences} />);
  expect(screen.queryByText('双轨工作台')).toBeNull();
  expect(screen.getAllByText(api.BUILTIN_THEME_PACKS.find((pack) => pack.id === 'classic')!.name)).toHaveLength(1);
  expect(screen.queryByText(api.BUILTIN_THEME_PACKS[0].name)).toBeNull();
});

it('the console drawer updates the same navigation as the workbench and delegates routing', async () => {
  const preferences = api.createConsolePreferences({
    storageKey: 'drawer',
    defaults: api.createDefaultSettings('#123456'),
    shellModes: ['kit', 'studio-top'] as const,
    defaultShellMode: 'kit',
    allowedPackIds: ['classic'],
  });
  const open = vi.fn();
  const Drawer = api.createConsoleSettingsDrawer({ preferences, onOpenWorkbench: open });
  render(<Drawer open onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole('button', { name: '顶栏画布' }));
  expect(preferences.getSnapshot().layout.shellMode).toBe('studio-top');
  fireEvent.click(screen.getByText('打开完整主题工作台'));
  expect(open).toHaveBeenCalledTimes(1);
});

it('selecting a theme in the workbench updates the shared appearance and supports an exact reset', () => {
  const preferences = api.createConsolePreferences({
    storageKey: 'appearance',
    defaults: api.createDefaultSettings('#123456'),
    shellModes: ['kit'] as const,
    defaultShellMode: 'kit',
    allowedPackIds: api.BUILTIN_THEME_PACKS.map((pack) => pack.id),
  });
  const initial = preferences.getSnapshot();
  expect(initial.appearance.density).toBe('compact');
  render(<api.ThemeWorkbench preferences={preferences} />);
  const pack = api.BUILTIN_THEME_PACKS[0];
  fireEvent.click(screen.getByRole('button', { name: pack.name }));
  expect(preferences.getSnapshot().appearance).toMatchObject({ uiStyle: pack.id, colorPrimary: pack.defaults.colorPrimary });
  fireEvent.click(screen.getByRole('button', { name: '恢复全部默认设置' }));
  expect(preferences.getSnapshot()).toEqual(initial);
});

it.each(['studio-top', 'dual-rail'] as const)('keeps the page outlet mounted when %s navigation is loading', (mode) => {
  render(
    <api.ConsoleShell
      mode={mode}
      menu={[]}
      onActivate={vi.fn()}
      collapsed={false}
      onCollapsedChange={vi.fn()}
      theme='light'
      fixedHeader
      fixSidebar
      brand='Brand'
      fallback='Loading navigation'
      responsive={{ screenMode: 'desktop', overlayOpen: false, onOverlayOpenChange: vi.fn() }}
      content='Application content'
    />,
  );
  expect(screen.getByText('Application content')).toBeTruthy();
  expect(screen.getByText('Loading navigation')).toBeTruthy();
});

it('renders one accessible heading per standalone appearance control', () => {
  const preferences = api.createConsolePreferences({
    storageKey: 'headings',
    defaults: api.createDefaultSettings('#123456'),
    shellModes: ['kit'] as const,
    defaultShellMode: 'kit',
    allowedPackIds: ['classic'],
  });
  render(<api.ThemeWorkbench preferences={preferences} />);
  for (const name of ['圆角风格', '界面密度', '表面材质']) {
    expect(screen.getAllByText(name)).toHaveLength(1);
    expect(screen.getByRole('heading', { name })).toBeTruthy();
  }
});
