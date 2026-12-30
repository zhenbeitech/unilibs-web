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
