import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));

describe('theme-packs.css & airy.css coexistence', () => {
  it('ships theme-packs.css with bordered, elevated, minimal surface recipes and fixed header blur', () => {
    const css = readFileSync(resolve(HERE, './theme-packs.css'), 'utf8');
    expect(css).toContain("data-surface-style='bordered'");
    expect(css).toContain("data-surface-style='elevated'");
    expect(css).toContain("data-surface-style='minimal'");
    expect(css).toContain("data-ui-style='airy'");
    expect(css).toContain('.unilibs-nav-header--fixed');
  });

  it('keeps legacy airy.css intact with .theme-scope-airy for sibling hosts', () => {
    const airyCss = readFileSync(resolve(HERE, './airy.css'), 'utf8');
    expect(airyCss).toContain('.theme-scope-airy');
    expect(airyCss).toContain('--ant-border-radius: 10px');
  });
});

describe('Modern Unilibs Design', () => {
  const css = readFileSync(resolve(HERE, '../shell.css'), 'utf8');

  function luminance(rule: string, token: string) {
    const hex = rule.match(new RegExp('--console-' + token + ': #([a-f0-9]{6});', 'i'))?.[1];
    if (!hex) throw new Error('Missing color for ' + token);
    return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const srgb = parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255;
      return sum + weight * (srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4);
    }, 0);
  }

  it.each(['light', 'dark'])('keeps small column labels legible on the %s header', (mode) => {
    const selector = "html" + (mode === 'dark' ? "[data-theme='dark']" : '') + "[data-ui-style='clerk'] .console-shell-root {";
    const rule = css.split(selector)[1]?.split('}')[0] ?? '';
    const fg = luminance(rule, 'text-secondary');
    const bg = luminance(rule, 'surface-subtle');
    expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect(css).toMatch(/\.ant-table-thead[^{}]*\{[^}]*color: var\(--console-text-secondary\)/);
  });
});

describe('Supabase Studio scoped skin & shell CSS', () => {
  it('ships supabase.css imported by theme-packs.css with strict html[data-ui-style=supabase] scoping', () => {
    const themePacksCss = readFileSync(resolve(HERE, './theme-packs.css'), 'utf8');
    expect(themePacksCss).toContain("@import './supabase.css';");

    const sbCss = readFileSync(resolve(HERE, './supabase.css'), 'utf8');
    // Dark & Light exact tokens
    for (const hex of ['#121212', '#171717', '#1f1f1f', '#2e2e2e', '#006239', '#f8f8f8', '#fcfcfc', '#ffffff', '#dfdfdf', '#3ecf8e']) {
      expect(sbCss).toContain(hex);
    }
    // Custom AntD component skins + hooks
    for (const selector of [
      '.ant-btn-primary',
      '.ant-btn-default',
      '.ant-btn-dangerous',
      '.ant-table-thead',
      '.ant-card',
      '.ant-tag',
      '.ant-input',
      '.ant-select-selector',
      '.ant-alert',
      '.ant-tabs',
      '.ant-modal-content',
      '.ant-drawer-content',
      '.unilibs-page-header',
      '.unilibs-table-actions-more',
      '.sb-code-chip',
    ]) {
      expect(sbCss).toContain(selector);
    }

    // Verify no top-level rule leaks outside html[data-ui-style='supabase'] (ignoring comments and @media/@supports wrappers)
    const stripped = sbCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const ruleHeaders = [...stripped.matchAll(/(^|\n)\s*([^@{}\n][^{}\n]*)\{/g)].map((m) => m[2].trim());
    expect(ruleHeaders.length).toBeGreaterThan(20);
    for (const header of ruleHeaders) {
      for (const part of header.split(',').map((s) => s.trim()).filter(Boolean)) {
        expect(part).toMatch(/^html(\[data-theme='dark'\])?\[data-ui-style='supabase'\]|^(\.dark)\[data-ui-style='supabase'\]/);
      }
    }
  });

  it('defines SupabaseStudioShell layout rules in shell.css', () => {
    const shellCss = readFileSync(resolve(HERE, '../shell.css'), 'utf8');
    for (const cls of [
      '.console-sb-shell',
      '.console-sb-topbar',
      '.console-sb-primary',
      '.console-sb-secondary',
      '.console-sb-group-title',
      '.console-sb-scaffold',
    ]) {
      expect(shellCss).toContain(cls);
    }
    // C3: shell.css defines supabase scope for ConsoleShell so it never falls back to clerk violet
    expect(shellCss).toContain("html[data-ui-style='supabase'] .console-shell-root");
    expect(shellCss).toContain("html[data-theme='dark'][data-ui-style='supabase'] .console-shell-root");
  });

  it('meets WCAG AA contrast on warning tags & danger buttons, preserves dynamic radii/table padding, and prevents theme-packs.css cascade clobbering (C1/C3/I4)', () => {
    const sbCss = readFileSync(resolve(HERE, './supabase.css'), 'utf8');
    const themePacksCss = readFileSync(resolve(HERE, './theme-packs.css'), 'utf8');

    // C1: Dark danger buttons use #fafafa text; Light warning uses AA-compliant #9a4d08
    expect(sbCss).toContain('--sb-danger-btn-fg: #fafafa;');
    expect(sbCss).toContain('--sb-warning: #9a4d08;');

    // I4: Radii wire dynamically to AntD CSS vars, table cell padding is not !important hardcoded, light table header uses #f3f3f3 with #666666 text
    expect(sbCss).toContain('--sb-radius-control: var(--ant-border-radius, 6px);');
    expect(sbCss).toContain('--sb-radius-card: var(--ant-border-radius-lg, 8px);');
    expect(sbCss).not.toMatch(/\.ant-table-tbody[^{]*>\s*td\s*\{[^}]*padding:\s*12px 16px !important/);
    expect(sbCss).toContain('--sb-table-header-bg: #f3f3f3;');
    expect(sbCss).toContain('--sb-fg-lighter: #666666;');

    // C3: theme-packs.css surface rules do not clobber supabase card borders or table header letter-spacing
    expect(themePacksCss).toContain("html[data-surface-style='bordered']:not([data-ui-style='supabase']) .ant-card");
    expect(themePacksCss).toContain("html[data-surface-style]:not([data-ui-style='supabase']) .ant-table-wrapper .ant-table-thead > tr > th");
  });
});
