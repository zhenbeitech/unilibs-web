import type { ComponentType } from 'react';
import { useStore } from '@tanstack/react-store';
import { Store } from '@tanstack/store';
import { DarkModeIcon, LightModeIcon } from '@zhenbei/unilibs-icons';
import { Button } from './components/ui/button';

/**
 * 亮暗主题机制（createDarkTheme 工厂）：storage 键与默认 mode 是产品决策，宿主注入。
 * 收敛自家族三处同款实现（2026-10-07）——三 mode TanStack store（超集骨）、
 * DOM class 观测切换、直改 class + 持久化三种同构形态：
 * - light/dark/system 三 mode，system 跟随 matchMedia 变化即时应用；
 * - html.dark class 应用 + localStorage 持久化（隐私模式写失败静默降级）；
 * - 无 window 环境（SSR/纯 node）不触 storage、不注册监听、不改 DOM。
 */

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeState {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
}

export interface DarkThemeOptions {
  /** 持久化键（产品决策，宿主注入） */
  storageKey: string;
  /** storage 无有效值时的初始 mode（默认 'light'） */
  defaultMode?: ThemeMode;
}

export interface DarkTheme {
  /** 主题状态源（宿主可用 @tanstack/react-store 的 useStore 细粒度订阅） */
  themeStore: Store<ThemeState>;
  /** 读取当前主题状态（mode + resolved） */
  useTheme(): ThemeState;
  setThemeMode(mode: ThemeMode): void;
  /** resolved 翻转（两态语义宿主入口，等价旧 toggleTheme） */
  toggleTheme(): void;
  /** 幂等初始化：按 storage 应用 html class 并同步 store（显式调用语义，宿主 main.tsx 用） */
  applyStoredTheme(): void;
  /** 工厂绑定的切换控件（header 右侧 icon 位；闭合本工厂的 store） */
  ThemeToggle: ComponentType;
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? getSystemTheme() : 'light';
}

function applyHtmlClass(resolved: 'light' | 'dark') {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
}

export function createDarkTheme(options: DarkThemeOptions): DarkTheme {
  const { storageKey, defaultMode = 'light' } = options;
  const hasBrowser = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

  function readStoredMode(): ThemeMode {
    if (!hasBrowser) return defaultMode;
    try {
      const stored = localStorage.getItem(storageKey);
      return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : defaultMode;
    } catch {
      /* 隐私模式等场景静默降级 */
      return defaultMode;
    }
  }

  const initialMode = readStoredMode();
  const initialResolved = resolveTheme(initialMode);
  applyHtmlClass(initialResolved);

  const themeStore = new Store<ThemeState>({ mode: initialMode, resolved: initialResolved });

  if (hasBrowser && typeof window.matchMedia === 'function') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (themeStore.state.mode === 'system') {
        const resolved = getSystemTheme();
        applyHtmlClass(resolved);
        themeStore.setState(() => ({ mode: 'system', resolved }));
      }
    });
  }

  function setThemeMode(mode: ThemeMode) {
    const resolved = resolveTheme(mode);
    applyHtmlClass(resolved);
    if (hasBrowser) {
      try {
        localStorage.setItem(storageKey, mode);
      } catch {
        /* 隐私模式等场景静默降级 */
      }
    }
    themeStore.setState(() => ({ mode, resolved }));
  }

  function toggleTheme() {
    setThemeMode(themeStore.state.resolved === 'dark' ? 'light' : 'dark');
  }

  function applyStoredTheme() {
    const mode = readStoredMode();
    const resolved = resolveTheme(mode);
    applyHtmlClass(resolved);
    themeStore.setState(() => ({ mode, resolved }));
  }

  function useTheme(): ThemeState {
    return useStore(themeStore, (s) => s);
  }

  /** 亮暗主题切换（dashboard-01 header 右侧控件位）；toggle 语义映射到 mode 切换 */
  function ThemeToggle() {
    const { resolved } = useTheme();

    return (
      <Button variant='ghost' size='icon-sm' onClick={() => setThemeMode(resolved === 'dark' ? 'light' : 'dark')} aria-label='切换亮暗主题'>
        <LightModeIcon className='hidden size-4 dark:block' />
        <DarkModeIcon className='size-4 dark:hidden' />
      </Button>
    );
  }

  return { themeStore, useTheme, setThemeMode, toggleTheme, applyStoredTheme, ThemeToggle };
}
