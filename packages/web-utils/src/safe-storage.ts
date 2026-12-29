/**
 * 安全存储访问（safe-storage）：家族统一的浏览器存储防御性封套。
 *
 * 一次解决三个问题：
 * 1. SSR / 脚本环境无 window → 返回 undefined，调用方按「无存储」降级；
 * 2. Safari 隐私模式 / 存储被禁用 → localStorage 访问本身可能抛错，探针包 try/catch；
 * 3. JSON 坏数据 → 解析失败回落默认值，不中断业务流。
 *
 * 键名与语义归宿主（产品决策），本模块只管「安全地读写」。
 * 领域级合并语义（如 theme settings 的 defaults/stored/initial 三层合并）不在此处，
 * 见 preferences/storage.ts。
 */

/** 是否为可用 Storage（防御duck-typing：注入桩/部分实现也要能过） */
export function isStorageLike(storage: unknown): storage is Storage {
  return Boolean(storage && typeof (storage as Storage).getItem === 'function' && typeof (storage as Storage).setItem === 'function');
}

/** 返回可安全使用的 localStorage；不可用环境返回 undefined */
export function getSafeStorage(): Storage | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  try {
    return isStorageLike(window.localStorage) ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export interface SafeJsonOptions {
  /** 注入自定义 Storage（默认走 getSafeStorage；测试/Taro 等场景用） */
  storage?: Storage;
}

/** 读 JSON 并容错：无存储/键不存在/坏 JSON 一律回落 fallback */
export function readJson<T>(key: string, fallback: T, options: SafeJsonOptions = {}): T {
  const storage = isStorageLike(options.storage) ? options.storage : getSafeStorage();
  if (!storage) {
    return fallback;
  }
  try {
    const raw = storage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** 写 JSON 并容错：无存储/超配额/禁写返回 false（不抛错） */
export function writeJson(key: string, value: unknown, options: SafeJsonOptions = {}): boolean {
  const storage = isStorageLike(options.storage) ? options.storage : getSafeStorage();
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
