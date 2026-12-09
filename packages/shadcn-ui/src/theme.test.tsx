// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDarkTheme } from './theme';

/**
 * createDarkTheme 契约（用例自家族同款 theme-store 测试随迁 + 工厂化扩展）：
 * 三 mode 语义、storage 水合、html.dark 应用、matchMedia 跟随、toggle/applyStoredTheme、
 * ThemeToggle 控件。jsdom 无 prefers-color-scheme，matchMedia 以 stubGlobal 注入。
 */
type ChangeListener = (event: unknown) => void;

function stubMatchMedia(initialMatches: boolean) {
  const listeners: Array<ChangeListener> = [];
  const mql = {
    matches: initialMatches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((_type: string, listener: ChangeListener) => {
      listeners.push(listener);
    }),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue(mql),
  );
  return {
    listeners,
    /** 切换系统主题偏好（listener 读 mql.matches，非事件载荷） */
    setMatches: (matches: boolean) => {
      mql.matches = matches;
    },
  };
}

const KEY = 'app_theme';

describe('createDarkTheme', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("setThemeMode('dark') 后 html.dark 生效且 storage 写入 mode", () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    theme.setThemeMode('dark');

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('dark');
    expect(theme.themeStore.state).toEqual({ mode: 'dark', resolved: 'dark' });
  });

  it("setThemeMode('light') 反之", () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    theme.setThemeMode('light');

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(KEY)).toBe('light');
    expect(theme.themeStore.state).toEqual({ mode: 'light', resolved: 'light' });
  });

  it("setThemeMode('system') 跟随 matchMedia（系统为 dark）", () => {
    stubMatchMedia(true);
    const theme = createDarkTheme({ storageKey: KEY });

    theme.setThemeMode('system');

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('system');
    expect(theme.themeStore.state).toEqual({ mode: 'system', resolved: 'dark' });
  });

  it("setThemeMode('system') 跟随 matchMedia（系统为 light）", () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    theme.setThemeMode('system');

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(theme.themeStore.state).toEqual({ mode: 'system', resolved: 'light' });
  });

  it('工厂创建时从 localStorage 水合初始 mode 并应用 class', () => {
    localStorage.setItem(KEY, 'dark');
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    expect(theme.themeStore.state.mode).toBe('dark');
    expect(theme.themeStore.state.resolved).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('storage 无有效值时落 defaultMode（注入 system 则 resolved 跟随系统）', () => {
    const { listeners, setMatches } = stubMatchMedia(true);
    const theme = createDarkTheme({ storageKey: KEY, defaultMode: 'system' });

    expect(theme.themeStore.state).toEqual({ mode: 'system', resolved: 'dark' });

    // system 模式下系统主题变化即时应用
    setMatches(false);
    listeners.forEach((listener) => listener({}));
    expect(theme.themeStore.state.resolved).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('toggleTheme：resolved 翻转并持久化', () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    theme.toggleTheme();
    expect(theme.themeStore.state).toEqual({ mode: 'dark', resolved: 'dark' });
    theme.toggleTheme();
    expect(theme.themeStore.state).toEqual({ mode: 'light', resolved: 'light' });
    expect(localStorage.getItem(KEY)).toBe('light');
  });

  it('applyStoredTheme：storage 被外部改动后幂等重应用', () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });
    expect(theme.themeStore.state.mode).toBe('light');

    localStorage.setItem(KEY, 'dark');
    theme.applyStoredTheme();

    expect(theme.themeStore.state).toEqual({ mode: 'dark', resolved: 'dark' });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('ThemeToggle：渲染 icon 位按钮，点击切换亮暗', () => {
    stubMatchMedia(false);
    const theme = createDarkTheme({ storageKey: KEY });

    const { rerender } = render(<theme.ThemeToggle />);
    const button = screen.getByRole('button', { name: '切换亮暗主题' });
    expect(button).toBeDefined();

    fireEvent.click(button);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('dark');

    rerender(<theme.ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: '切换亮暗主题' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
