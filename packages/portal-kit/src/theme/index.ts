import { createPersistStore, useStore } from '../store';
import type { PortalStorage, Store } from '../store';

export interface PortalThemeOptions<K extends string, T> {
  storage?: PortalStorage;
  /** 主题键白名单 */
  keys: ReadonlyArray<K>;
  /** 缺省主题键（脏值/未持久化时的回落） */
  defaultKey: K;
  /** 持久化 storage 键 */
  storageKey: string;
  /** 持久化结构版本（与 storage 记录不一致且提供 migrate 时走迁移） */
  version: number;
  /** 旧结构迁移（返回 null/undefined 保留 initial） */
  migrate?: (legacy: unknown, fromVersion: number) => { key: K } | null | undefined;
  /** 每个主题对应的宿主令牌 */
  tokens: Record<K, T>;
}

export interface PortalThemeSystem<K extends string, T> {
  themeStore: Store<{ key: K }>;
  isThemeKey: (value: unknown) => value is K;
  /** 当前激活主题 key（脏值兜底后），非 React 通道也可用 */
  activeThemeKey: () => K;
  /** 当前激活主题的 JS 通道 token */
  activeThemeTokens: () => T;
  setTheme: (key: K) => void;
  /** React 订阅口：主题 key 变化触发重渲（主题选择卡、TopBar 等消费） */
  useThemeKey: () => K;
}

export function createThemeSystem<K extends string, T>(options: PortalThemeOptions<K, T>): PortalThemeSystem<K, T> {
  const { keys, defaultKey, storageKey, version, migrate, tokens, storage } = options;

  function isThemeKey(value: unknown): value is K {
    return typeof value === 'string' && (keys as ReadonlyArray<string>).includes(value);
  }

  const themeStore = createPersistStore<{ key: K }>({
    storage,
    key: storageKey,
    version,
    initial: { key: defaultKey },
    migrate,
  });

  function activeThemeKey(): K {
    const { key } = themeStore.getState();
    return isThemeKey(key) ? key : defaultKey;
  }

  function activeThemeTokens(): T {
    return tokens[activeThemeKey()];
  }

  function setTheme(key: K): void {
    themeStore.setState({ key });
  }

  function useThemeKey(): K {
    return useStore(themeStore, (state) => (isThemeKey(state.key) ? state.key : defaultKey));
  }

  return { themeStore, isThemeKey, activeThemeKey, activeThemeTokens, setTheme, useThemeKey };
}
