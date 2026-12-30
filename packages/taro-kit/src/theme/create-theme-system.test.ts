import { beforeEach, describe, expect, it, vi } from 'vitest';
import Taro from 'virtual:taro/api';
import { createCssVarThemeSystem } from './create-theme-system';
import type { NativeThemeTokens } from './create-theme-system';

/**
 * 多主题系统工厂契约：缺省键、切换跟随、持久化往返（{version, state} 包装 +
 * 150ms 防抖）、版本迁移、脏键兜底、varStyle/pageStyle 派生。
 * 测试用两键迷你系统（keys: alpha/beta），宿主八主题同机制。
 */
type TestKey = 'alpha' | 'beta';

const KEYS: ReadonlyArray<TestKey> = ['alpha', 'beta'];

const TOKENS: Record<TestKey, NativeThemeTokens & { heroFrom: string }> = {
  alpha: { primary: '#00aa00', bg: '#fafafa', tabColor: '#666666', bgTextStyle: 'dark', heroFrom: '#003300' },
  beta: { primary: '#0000aa', bg: '#0a0a0a', tabColor: '#999999', bgTextStyle: 'light', heroFrom: '#000033' },
};

const CSS_VARS: Record<TestKey, Readonly<Record<string, string>>> = {
  alpha: { '--portal-primary': '#00aa00', '--portal-bg': '#fafafa' },
  beta: { '--portal-primary': '#0000aa', '--portal-bg': '#0a0a0a' },
};

function build(migrate?: (legacy: unknown, fromVersion: number) => { key: TestKey } | null | undefined) {
  return createCssVarThemeSystem<TestKey, NativeThemeTokens & { heroFrom: string }>({
    keys: KEYS,
    defaultKey: 'alpha',
    storageKey: 'theme',
    version: 2,
    migrate,
    tokens: TOKENS,
    cssVars: CSS_VARS,
  });
}

/** 重引工厂走水合迁移。vi.resetModules 后 alias 模块一并重求值，须先把内存 map
 *  接回新实例再动态 import——工厂模块装载即水合（经 createPersistStore），顺序不能反。 */
async function importFreshSystem(mem: Record<string, unknown>) {
  vi.resetModules();
  const taro = (await import('virtual:taro/api')).default;
  vi.mocked(taro.setStorageSync).mockImplementation((key, value) => {
    mem[key as string] = value;
  });
  vi.mocked(taro.getStorageSync).mockImplementation((key) => (mem[key as string] ?? '') as never);
  const mod = await import('./create-theme-system');
  return mod.createCssVarThemeSystem<TestKey, NativeThemeTokens & { heroFrom: string }>({
    keys: KEYS,
    defaultKey: 'alpha',
    storageKey: 'theme',
    version: 2,
    migrate: (legacy) => {
      const key = (legacy as { key?: unknown } | null)?.key;
      return { key: key === 'beta' ? 'beta' : 'alpha' };
    },
    tokens: TOKENS,
    cssVars: CSS_VARS,
  });
}

describe('theme/create-theme-system', () => {
  let mem: Record<string, unknown>;
  let system: ReturnType<typeof build>;

  beforeEach(() => {
    mem = {};
    vi.mocked(Taro.setStorageSync).mockImplementation((key, value) => {
      mem[key as string] = value;
    });
    vi.mocked(Taro.getStorageSync).mockImplementation((key) => (mem[key as string] ?? '') as never);
    system = build((legacy) => {
      const key = (legacy as { key?: unknown } | null)?.key;
      return { key: key === 'beta' ? 'beta' : 'alpha' };
    });
    system.themeStore.setState({ key: 'alpha' });
  });

  it('缺省主题为 defaultKey，activeThemeTokens 取 JS 通道镜像', () => {
    expect(system.activeThemeKey()).toBe('alpha');
    expect(system.activeThemeTokens()).toEqual(TOKENS.alpha);
    expect(system.isThemeKey('beta')).toBe(true);
    expect(system.isThemeKey('bogus')).toBe(false);
    expect(system.isThemeKey(42)).toBe(false);
  });

  it('setTheme 切换后 activeThemeKey / activeThemeTokens 跟随', () => {
    system.setTheme('beta');
    expect(system.activeThemeKey()).toBe('beta');
    expect(system.activeThemeTokens().primary).toBe('#0000aa');
    expect(system.activeThemeTokens().bgTextStyle).toBe('light');
  });

  it('varStyle/pageStyle 派生：变量整串 + page 底色拼接', () => {
    expect(system.varStyle.alpha).toBe('--portal-primary: #00aa00; --portal-bg: #fafafa');
    expect(system.pageStyle.beta).toBe(`${system.varStyle.beta}; background-color: var(--portal-bg)`);
  });

  it('持久化往返：写入 storage 后可被读取口还原（写侧 150ms 防抖）', async () => {
    system.setTheme('beta');
    await new Promise((resolve) => setTimeout(resolve, 200));
    const raw = Taro.getStorageSync('theme') as { version: number; state: { key: string } };
    expect(raw.version).toBe(2);
    expect(raw.state.key).toBe('beta');
  });

  it('v1 旧记录迁移：白名单外旧 key 折回 defaultKey，白名单内原样保留', async () => {
    mem['theme'] = { version: 1, state: { key: 'vivid' } };
    const fresh = await importFreshSystem(mem);
    expect(fresh.activeThemeKey()).toBe('alpha');

    mem['theme'] = { version: 1, state: { key: 'beta' } };
    const fresh2 = await importFreshSystem(mem);
    expect(fresh2.activeThemeKey()).toBe('beta');
  });

  it('脏 key 兜底：读取口把非法值折回 defaultKey', () => {
    system.themeStore.setState({ key: 'bogus' as never });
    expect(system.activeThemeKey()).toBe('alpha');
    expect(system.useThemeKey).toBeTypeOf('function');
    expect(system.ThemeProvider).toBeTypeOf('function');
    expect(system.ThemePageMeta).toBeTypeOf('function');
  });
});
