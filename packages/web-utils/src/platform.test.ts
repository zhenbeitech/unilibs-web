import { expect, it, vi } from 'vitest';
import * as web from './index.js';
import manifest from '../package.json';

it('is safe to load without a DOM or a UI framework', async () => {
  expect(Object.keys(manifest.dependencies).sort()).toEqual(['@zhenbei/unilibs-base', '@zhenbei/unilibs-http', 'clsx', 'tailwind-merge']);
  expect(manifest).not.toHaveProperty('peerDependencies');
  expect(web.getInitialScreenMode()).toBe('desktop');
  expect(web.getSystemTheme()).toBe('light');
  expect(web.getSafeStorage()).toBeUndefined();
  expect(web.readJson('key', 'fallback')).toBe('fallback');
  expect(web.writeJson('key', 'value')).toBe(false);
  expect(await web.copyText('test')).toBe(false);
  const storage = web.createBrowserStorageAdapter();
  storage.setItem('key', 'value');
  expect(storage.getItem('key')).toBe('value');
  expect(web.cn('px-1', 'px-2')).toBe('px-2');
});

it('preserves breakpoints and sidebar widths', () => {
  expect([767, 768, 991, 992].map(web.resolveScreenMode)).toEqual(['mobile', 'tablet', 'tablet', 'desktop']);
  expect(web.getInlineSidebarWidth('desktop', false)).toBe(208);
  expect(web.getInlineSidebarWidth('desktop', true)).toBe(80);
});

it('uses an isolated memory adapter when browser storage is blocked', () => {
  const blocked = { get localStorage(): never { throw new Error('denied'); } };
  vi.stubGlobal('window', blocked);
  try {
    expect(web.getSafeStorage()).toBeUndefined();
    const first = web.createBrowserStorageAdapter();
    first.setItem('key', 'value');
    expect(first.getItem('key')).toBe('value');
    expect(web.createBrowserStorageAdapter().getItem('key')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
