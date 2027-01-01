import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ConfirmProvider,
  SHADCN_THEME_PACKS,
  coerceShadcnThemeSettings,
  createShadcnThemeProvider,
  useConfirm,
} from '../index';

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-ui-style');
  document.documentElement.removeAttribute('data-radius');
  document.documentElement.removeAttribute('data-density');
  document.documentElement.removeAttribute('data-surface-style');
  document.documentElement.classList.remove('dark');
});

afterEach(cleanup);

describe('shadcn-patterns pure CSS ThemeProvider & ConfirmProvider (Task 2)', () => {
  it('coerces legacy AntD storage values (classic/mixed/kit) safely to supabase defaults (RF1)', () => {
    const coerced = coerceShadcnThemeSettings({
      uiStyle: 'classic',
      navLayout: 'mixed',
      shellMode: 'kit',
      themeMode: 'dark',
      radiusPreset: 'medium',
      density: 'comfortable',
      surfaceStyle: 'bordered',
    });

    expect(coerced.uiStyle).toBe('supabase');
    expect(coerced.navLayout).toBe('supabase-studio');
    expect(coerced.themeMode).toBe('dark');
    expect(coerced.radiusPreset).toBe('medium');
    expect(SHADCN_THEME_PACKS.map((p) => p.id)).toEqual(['supabase', 'linear', 'clerk', 'stripe']);
  });

  it('syncs DOM attributes and .dark class cleanly without any AntD ConfigProvider', () => {
    const { ThemeProvider, useThemeContext } = createShadcnThemeProvider({
      storageKey: 'test.shadcn.theme',
    });

    function Probe() {
      const ctx = useThemeContext();
      return (
        <div>
          <span data-testid='pack'>{ctx.uiStyle}</span>
          <span data-testid='layout'>{ctx.navLayout}</span>
          <button type='button' onClick={() => ctx.updateThemePreferences({ themeMode: 'dark' })}>
            暗色
          </button>
          <button type='button' onClick={() => ctx.applyUiStyle('linear')}>
            Linear
          </button>
          <button type='button' onClick={() => ctx.updateLayoutPreferences({ navLayout: 'dual-rail' })}>
            双轨
          </button>
        </div>
      );
    }

    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('pack').textContent).toBe('supabase');
    expect(document.documentElement.getAttribute('data-ui-style')).toBe('supabase');

    fireEvent.click(screen.getByRole('button', { name: '暗色' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Linear' }));
    expect(document.documentElement.getAttribute('data-ui-style')).toBe('linear');

    fireEvent.click(screen.getByRole('button', { name: '双轨' }));
    expect(screen.getByTestId('layout').textContent).toBe('dual-rail');
  });

  it('resolves ConfirmProvider promise true on confirm and false on cancel', async () => {
    const results: Array<boolean> = [];

    function Trigger() {
      const confirm = useConfirm();
      return (
        <button
          type='button'
          onClick={async () => {
            results.push(await confirm({ title: '确认删除用户？', description: '此操作不可撤销', destructive: true, confirmText: '确认删除' }));
          }}
        >
          删除
        </button>
      );
    }

    render(
      <ConfirmProvider>
        <Trigger />
      </ConfirmProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '删除' }));
    expect(screen.getByText('确认删除用户？')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));
    await waitFor(() => expect(results).toEqual([true]));

    fireEvent.click(screen.getByRole('button', { name: '删除' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    await waitFor(() => expect(results).toEqual([true, false]));
  });

  it('defines full compact/comfortable/spacious density variables and wires controls, tables, cards, and pages in themes.css', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(resolve(here, './themes.css'), 'utf8');

    for (const density of ['compact', 'comfortable', 'spacious']) {
      expect(css).toContain(`html[data-density='${density}']`);
    }
    for (const token of ['--density-font-size', '--density-font-size-sm', '--badge-h', '--badge-font-size', '--control-h', '--control-h-sm', '--cell-py', '--cell-px', '--section-pad', '--card-pad', '--metric-pad', '--page-gap', '--page-pad-y', '--topbar-h', '--nav-item-h']) {
      expect(css).toContain(token);
    }
    for (const slot of ['input', 'textarea', 'button', 'segmented-control', 'data-table', 'table-cell', 'page-section-body', 'card', 'metric-card']) {
      expect(css).toContain(`data-slot='${slot}'`);
    }
    expect(css).toContain("html[data-density] [data-page-container='true']");
  });
});
