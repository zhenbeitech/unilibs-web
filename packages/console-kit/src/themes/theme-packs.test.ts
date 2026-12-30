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
