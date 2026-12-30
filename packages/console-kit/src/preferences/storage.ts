/**
 * 主题设置持久化（@zhenbei/unilibs-console-kit · preferences）
 *
 * 存储键与默认值经工厂注入（键名是产品决策，如 console-theme-settings）；
  * 读写防御（SSR 守卫 + 坏 JSON 吞错回落）是机制。
 *
 * navLayout 迁移读路径（2026-09-24 设计 §6.2，内置 kit、三仓零绑定即生效；
 * 2026-09-25 二次修订 side→mixed）：存储数据缺 navLayout 且带旧 layout 时，
 * 经 legacyLayoutToNavLayout 推导（side→mixed / mix→mixed / top→top）；
 * 显式 navLayout（存储或 initialSettings）恒优先于迁移值。写路径只整体写回传入对象，残留旧 layout 键无害。
 *
 * 一次性纠偏（2026-09-25，settingsVersion 机制）：窗口期旧映射（side→classic）曾把
 * 机器推导值固化落盘为 {layout, navLayout, 无版本标记}，使 side→mixed 新迁移被短路
 * （用户卡死 classic）。读路径仅对「无版本标记 + 带旧 layout 键 + navLayout 恰等于
 * V1 映射产出」的存储值按现行映射重推导；带版本标记（用户此后主动选择）与
 * rail/workspace 等机器永不产出的特例一律不动。写路径统一盖章
 * THEME_SETTINGS_STORAGE_VERSION。版本判定读存储原文 parsedSettings 而非 merged
 * （defaults 携带的版本号会掩盖存量无标记状态）。
 *
 * uiStyle 视觉风格轴（2026-10-12 theme-abstraction 设计）：读写随 ThemeSettings
 * merge 走（存量 JSON 无该键 → 缺省 defaults.uiStyle 即 'classic'，红线 1）。
 * 另提供快照 side-key（`${storageKey}:ui-style-snapshot`）：应用非 classic 预设前
 * stash 当前 { colorPrimary, compactAlgorithm }（已有不覆盖，防嵌套切换丢底），
 * 回切 classic 时 pop 整组恢复（读即清，防快照永久泄漏）；坏 JSON 吞错按缺失处理。
 */

import { legacyLayoutToNavLayout, legacyLayoutToNavLayoutV1 } from '@zhenbei/unilibs-web-utils';
import { THEME_SETTINGS_STORAGE_VERSION } from './schema';
import type { ThemeSettings } from './schema';

/** 应用非 classic 视觉风格前的主题偏好快照（回切 classic 时整组恢复；明暗不归风格预设管） */
export interface UiStyleSnapshot {
  colorPrimary: string;
  compactAlgorithm: boolean;
}

export interface ThemeSettingsStorage {
  readStoredThemeSettings: (initialSettings?: Partial<ThemeSettings>, baseOverrides?: Partial<ThemeSettings>) => ThemeSettings;
  persistThemeSettings: (themeSettings: ThemeSettings) => void;
  /** 可选：判断当前浏览器存储中是否已存在有效用户持久化记录（供 externalThemeProfile 判定用户优先权） */
  hasStoredThemeSettings?: () => boolean;
  /**
   * 应用非 classic 预设前暂存主题偏好快照；已有快照不覆盖（防嵌套切换丢底）。
   * **可选**（2026-10-12 加法式）：kit createThemeSettingsStorage 产物恒带；
   * 存量宿主手搓的存储绑定（仅读写两件）经源码直链即时受检——缺省时
   * applyUiStyle 优雅降级（无快照机制但不破坏），保证三宿主存量零破坏（红线）。
   */
  stashUiStyleSnapshot?: (snapshot: UiStyleSnapshot) => void;
  /** 回切 classic 时弹出快照（读即清）；无快照或坏 JSON 得 null（吞错按既有防御） */
  popUiStyleSnapshot?: () => UiStyleSnapshot | null;
}

export function createThemeSettingsStorage(options: { storageKey: string; defaults: ThemeSettings; migrateOnUpgrade?: boolean }): ThemeSettingsStorage {
  const { storageKey, defaults, migrateOnUpgrade = false } = options;

  // 快照 side-key：随宿主 storageKey 作用域隔离，多宿主同 localStorage 互不可见
  const uiStyleSnapshotKey = `${storageKey}:ui-style-snapshot`;

  function stashUiStyleSnapshot(snapshot: UiStyleSnapshot): void {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      if (!window.localStorage.getItem(uiStyleSnapshotKey)) {
        window.localStorage.setItem(uiStyleSnapshotKey, JSON.stringify(snapshot));
      }
    } catch (error) {
      console.error('Failed to stash ui style snapshot', error);
    }
  }

  function popUiStyleSnapshot(): UiStyleSnapshot | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(uiStyleSnapshotKey);
      window.localStorage.removeItem(uiStyleSnapshotKey);

      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as unknown;

      // 合法 JSON 但非快照对象（null/数组/原始值）同按缺失处理，防脏数据整组写回
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }

      return parsed as UiStyleSnapshot;
    } catch (error) {
      console.error('Failed to pop ui style snapshot', error);
      return null;
    }
  }

  return {
    stashUiStyleSnapshot,
    popUiStyleSnapshot,
    hasStoredThemeSettings(): boolean {
      if (typeof window === 'undefined') {
        return false;
      }
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (!stored) return false;
        const parsed = JSON.parse(stored) as { settingsVersion?: unknown };
        if (migrateOnUpgrade) {
          const storedVersion = typeof parsed?.settingsVersion === 'number' ? parsed.settingsVersion : 0;
          if (storedVersion < THEME_SETTINGS_STORAGE_VERSION) {
            return false;
          }
        }
        return true;
      } catch {
        return false;
      }
    },
    readStoredThemeSettings(initialSettings?: Partial<ThemeSettings>, baseOverrides?: Partial<ThemeSettings>): ThemeSettings {
      const filteredBaseOverrides = baseOverrides
        ? (Object.fromEntries(
            Object.entries(baseOverrides).filter(([_, value]) => value !== undefined),
          ) as Partial<ThemeSettings>)
        : {};
      const filteredInitialSettings = initialSettings
        ? (Object.fromEntries(
            Object.entries(initialSettings).filter(([_, value]) => value !== undefined),
          ) as Partial<ThemeSettings>)
        : {};

      if (typeof window === 'undefined') {
        return { ...defaults, ...filteredBaseOverrides, ...filteredInitialSettings };
      }

      try {
        const stored = window.localStorage.getItem(storageKey);

        if (!stored) {
          return { ...defaults, ...filteredBaseOverrides, ...filteredInitialSettings };
        }

        const parsedSettings = JSON.parse(stored);

        // 宿主显式启用 migrateOnUpgrade 时，旧版本存储直接按新默认重建（适用于无存量兼容包袱的新项目）
        const storedVersion = typeof parsedSettings.settingsVersion === 'number' ? parsedSettings.settingsVersion : 0;
        if (migrateOnUpgrade && storedVersion < THEME_SETTINGS_STORAGE_VERSION) {
          return {
            ...defaults,
            ...filteredBaseOverrides,
            ...filteredInitialSettings,
          };
        }

        const merged: ThemeSettings = {
          ...defaults,
          ...filteredBaseOverrides,
          ...parsedSettings,
          ...filteredInitialSettings,
        };

        // 存量存储未写 density 时，从 compactAlgorithm 派生（compactAlgorithm=true → compact；false → comfortable）
        if (parsedSettings.density === undefined && filteredInitialSettings.density === undefined && typeof parsedSettings.compactAlgorithm === 'boolean') {
          merged.density = parsedSettings.compactAlgorithm ? 'compact' : 'comfortable';
        }

        // 旧 layout 偏好迁移：仅当存储与 initialSettings 都未显式给出 navLayout 时推导
        if (parsedSettings.navLayout === undefined && filteredInitialSettings.navLayout === undefined && parsedSettings.layout !== undefined) {
          merged.navLayout = legacyLayoutToNavLayout(parsedSettings.layout);
        }

        // 一次性纠偏（settingsVersion，见文件头）：仅命中窗口期机器写回特征——
        // 无版本标记 + 带旧 layout + navLayout 恰等于 V1 映射产出；版本判定必须读
        // 存储原文 parsedSettings（merged 上 defaults 携带的版本号会掩盖无标记状态），
        // 且 initialSettings 显式 navLayout 时宿主初值恒赢。
        if (
          parsedSettings.settingsVersion === undefined &&
          filteredInitialSettings.navLayout === undefined &&
          parsedSettings.layout !== undefined &&
          parsedSettings.navLayout !== undefined &&
          parsedSettings.navLayout === legacyLayoutToNavLayoutV1(parsedSettings.layout)
        ) {
          merged.navLayout = legacyLayoutToNavLayout(parsedSettings.layout);
        }

        return merged;
      } catch (error) {
        console.error('Failed to parse theme settings from local storage', error);
        return { ...defaults, ...initialSettings };
      }
    },

    persistThemeSettings(themeSettings: ThemeSettings): void {
      if (typeof window === 'undefined') {
        return;
      }

      try {
        // 写路径统一盖章当前存储版本：纠偏后的读值随挂载落盘自动带上标记，
        // 此后用户主动选择永不再被纠偏触碰（v3 迁移须另立 settingsVersion < 3 门）。
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ ...themeSettings, settingsVersion: THEME_SETTINGS_STORAGE_VERSION }),
        );
      } catch (error) {
        console.error('Failed to persist theme settings', error);
      }
    },
  };
}
