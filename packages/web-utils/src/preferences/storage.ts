import { getSafeStorage, isStorageLike } from '../safe-storage.js';
import {
  DEFAULT_THEME_SETTINGS_STORAGE_KEY, THEME_SETTINGS_STORAGE_VERSION, defaultSettings,
  legacyLayoutToNavLayout, legacyLayoutToNavLayoutV1,
  type ThemeSettings, type ThemeStorageReadOptions, type ThemeStorageWriteOptions,
} from './schema.js';

export function readStoredThemeSettings(options: ThemeStorageReadOptions = {}): ThemeSettings {
  const defaults = options.defaults ?? defaultSettings;
  const initialSettings = options.initialSettings;
  const storage = isStorageLike(options.storage) ? options.storage : getSafeStorage();
  const storageKey = options.storageKey ?? DEFAULT_THEME_SETTINGS_STORAGE_KEY;

  if (!storage) {
    return { ...defaults, ...initialSettings };
  }

  try {
    const stored = storage.getItem(storageKey);

    if (!stored) {
      return { ...defaults, ...initialSettings };
    }

    const parsedSettings = JSON.parse(stored);
    const filteredInitialSettings = initialSettings
      ? (Object.fromEntries(Object.entries(initialSettings).filter(([, value]) => value !== undefined)) as Partial<ThemeSettings>)
      : {};

    const merged: ThemeSettings = {
      ...defaults,
      ...parsedSettings,
      ...filteredInitialSettings,
    };

    // 旧 layout 偏好迁移（与 runtime-kit createThemeSettingsStorage 读路径同语义）：
    // 仅当存储与 initialSettings 都未显式给出 navLayout 时，由旧 layout 推导
    if (parsedSettings.navLayout === undefined && filteredInitialSettings.navLayout === undefined && parsedSettings.layout !== undefined) {
      merged.navLayout = legacyLayoutToNavLayout(parsedSettings.layout);
    }

    // 一次性纠偏（settingsVersion，与 kit 读路径同语义）：仅命中窗口期机器写回特征——
    // 无版本标记 + 带旧 layout + navLayout 恰等于 V1 映射产出；版本判定读存储原文
    // parsedSettings（defaults 携带的版本号会掩盖无标记状态），initialSettings 显式
    // navLayout 时宿主初值恒赢；带标记与 rail/workspace 等特例一律不动。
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
}

export function persistThemeSettings(themeSettings: ThemeSettings, options: ThemeStorageWriteOptions = {}): void {
  const storage = isStorageLike(options.storage) ? options.storage : getSafeStorage();
  const storageKey = options.storageKey ?? DEFAULT_THEME_SETTINGS_STORAGE_KEY;

  if (!storage) {
    return;
  }

  try {
    // 写路径统一盖章当前存储版本（与 kit persistThemeSettings 同语义）：
    // 纠偏后的读值落盘即带标记，此后永不再被纠偏触碰（v3 迁移另立 settingsVersion < 3 门）。
    storage.setItem(storageKey, JSON.stringify({ ...themeSettings, settingsVersion: THEME_SETTINGS_STORAGE_VERSION }));
  } catch (error) {
    console.error('Failed to persist theme settings', error);
  }
}
