import { useSyncExternalStore } from 'react';

/**
 * pinia + persistedstate 的零依赖等价物（React 18 内建 useSyncExternalStore）。
 *
 * - createStore：内存订阅仓库（content 缝用，不落盘）。
 * - createPersistStore：带懒水合的持久化仓库——创建时读 storage（key 下存
 *   {version, state} 包装；无包装的裸 state 视为 pinia 时代遗留，交给 migrate
 *   判定，复刻 weapp store/index.ts:9-18 的水合前 legacy 迁移语义），
 *   写侧 150ms 防抖落盘。
 * - useStore(store, selector?)：React 侧订阅；selector 必须返回稳定引用
 *   （state 切片或原始值），不要在 selector 里现场 new 对象。
 */

export interface Store<T> {
  getState: () => T;
  /** Stable snapshot shared by server rendering and the first client render. */
  getServerSnapshot?: () => T;
  setState: (next: T | ((prev: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    setState: (next) => {
      const value = typeof next === 'function' ? (next as (prev: T) => T)(state) : next;
      if (Object.is(value, state)) {
        return;
      }
      state = value;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export interface PersistOptions<T> {
  storage?: PortalStorage;
  /** storage 键（与宿主历史键名对齐，便于同 appid 用户平滑迁移） */
  key: string;
  /** 结构版本；与 storage 记录不一致且提供了 migrate 时走迁移 */
  version: number;
  initial: T;
  /**
   * 旧结构迁移：入参 (水合到的原始值, 来源版本)。来源 0 = 无版本包装的裸 state
   * （pinia persistedstate 时代）；返回 null/undefined 表示无法迁移，保留 initial。
   */
  migrate?: (legacy: unknown, fromVersion: number) => T | null | undefined;
}

export interface PortalStorage {
  read(key: string): unknown;
  write(key: string, value: unknown): void;
}

// Resolve localStorage on first access so importing the package also works on a server.
const browserStorage: PortalStorage = {
  read: (key) => globalThis.localStorage?.getItem(key),
  write: (key, value) => globalThis.localStorage?.setItem(key, JSON.stringify(value)),
};

function readStorageRaw(storage: PortalStorage, key: string): unknown {
  try {
    const raw = storage.read(key);
    return typeof raw === 'string' && raw ? JSON.parse(raw) : raw;
  } catch {
    return undefined;
  }
}

export function createPersistStore<T extends object>(options: PersistOptions<T>): Store<T> {
  const storage = options.storage ?? browserStorage;
  const store = createStore<T>(options.initial);
  let hydrated = false;
  let writeTimer: ReturnType<typeof setTimeout> | null = null;

  const hydrate = (): void => {
    if (hydrated) {
      return;
    }
    hydrated = true;
    const parsed = readStorageRaw(storage, options.key);
    if (!parsed || typeof parsed !== 'object') {
      return;
    }
    const rec = parsed as { version?: unknown; state?: unknown };
    if (typeof rec.version === 'number' && 'state' in rec) {
      if (rec.version === options.version && rec.state && typeof rec.state === 'object') {
        store.setState({ ...(options.initial as object), ...(rec.state as object) } as T);
      } else if (options.migrate) {
        const migrated = options.migrate(rec.state, rec.version);
        if (migrated) {
          store.setState(migrated);
        }
      }
      return;
    }
    // 无版本包装：上一代裸 state
    if (options.migrate) {
      const migrated = options.migrate(parsed, 0);
      if (migrated) {
        store.setState(migrated);
      }
    }
  };

  const persist = (state: T): void => {
    if (writeTimer) {
      clearTimeout(writeTimer);
    }
    writeTimer = setTimeout(() => {
      writeTimer = null;
      try {
        storage.write(options.key, { version: options.version, state });
      } catch {
        // Keep the in-memory state when persistence is unavailable or full.
      }
    }, 150);
  };

  // 创建即水合（与 pinia 在模块装载时迁移的时机一致，避免首帧后再闪旧值）
  hydrate();

  return {
    getState: () => {
      hydrate();
      return store.getState();
    },
    setState: (next) => {
      hydrate();
      const prev = store.getState();
      store.setState(next);
      if (store.getState() !== prev) {
        persist(store.getState());
      }
    },
    getServerSnapshot: () => options.initial,
    subscribe: store.subscribe,
  };
}

export function useStore<T extends object>(store: Store<T>): T;
export function useStore<T extends object, TSelected>(store: Store<T>, selector: (state: T) => TSelected): TSelected;
export function useStore<T extends object, TSelected>(store: Store<T>, selector?: (state: T) => TSelected): T | TSelected {
  const select = (state: T) => (selector ? selector(state) : state);
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.getState()),
    () => select(store.getServerSnapshot ? store.getServerSnapshot() : store.getState()),
  );
}
