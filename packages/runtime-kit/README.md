# @zhenbei/unilibs-runtime-kit

React 运行时机制层：access / navigation / auth / feedback / query / preferences /
logger / plugin / telemetry / contracts——宿主实现端口，本包只定义与消费端口
（接口优先，零宿主业务耦合）。

## 核心导出

- `createQueryClientBootstrap`：QueryClient 引导骨架工厂（全局单例 + 错误处理 + 端口接线）；
- `createLocalStorageSessionStore` / `sessionPrefixKeys`：会话 token 存取（键名经 prefix 注入）；
- `canAccessRoute` / 路由访问检查：权限判定骨架；
- menu-tree / 路由元数据：菜单树构建与页面标题生成；
- preferences 域：主题/布局偏好 schema 与存储工厂。

## 最小用法

```tsx
import { createQueryClientBootstrap } from '@zhenbei/unilibs-runtime-kit';

export const { getGlobalQueryClient, getContext, Provider } = createQueryClientBootstrap({
  accessPort: { /* 宿主 token 判定与用户解析 */ },
});
```

## 控制台偏好配置

同一应用的抽屉、主题工作台、导航和导入导出共用一个实例。每个应用指定独立的
`storageKey`。如果产品按账号隔离偏好，切换账号时按新的键重新创建实例。
服务端渲染时按请求创建实例。

```tsx
import { useSyncExternalStore } from 'react';
import {
  BUILTIN_THEME_PACKS, createConsolePreferences, createDefaultSettings,
  createPerModeLayoutStore, createThemeProvider, createUnilibsThemeConfig,
} from '@zhenbei/unilibs-runtime-kit';

const defaults = createDefaultSettings('#1677ff');
const preferences = createConsolePreferences({
  storageKey: 'example:console:preferences',
  defaults,
  shellModes: ['standard', 'workspace'],
  defaultShellMode: 'standard',
  allowedPackIds: BUILTIN_THEME_PACKS.map(pack => pack.id),
});

export const navigation = createPerModeLayoutStore({ preferences });
export const { ThemeProvider, useThemeContext } = createThemeProvider({
  preferences, defaults, themePacks: BUILTIN_THEME_PACKS, createThemeConfig: createUnilibsThemeConfig,
});
export function usePreferences() {
  return useSyncExternalStore(preferences.subscribe, preferences.getSnapshot, preferences.getServerSnapshot);
}
```

把 `ThemeProvider` 挂在应用根部。通过 `useThemeContext()` 调整外观和布局，
用 `preferences.setNavigation('standard', 'mixed')` 同时切换工作台与导航。
卸载整个应用时调用 `navigation.dispose()`。抽屉开关、移动端菜单展开状态和屏幕尺寸只在内存中保存。

| 配置区 | 持久化内容 |
| --- | --- |
| `schemaVersion` | 当前为 1 |
| `appearance` | 主题包、明暗模式、主色、密度、圆角、表面材质 |
| `layout` | 工作台、导航布局与配色、宽度、滚动、固定栏、各模式的折叠状态 |
| `display` | 灰度、色弱模式 |

- 导出使用 `JSON.stringify(preferences.getSnapshot(), null, 2)`。导入调用
  `preferences.importJSON(text)`，整份校验成功才替换。返回值表示是否应用成功。
  `preferences.reset()` 恢复应用默认值。
- 浏览器按同源同键同步。写入前读取最新快照，已落盘的其他字段会保留。
  真正同时写入时以最后一次成功写入为准。
- 订阅 `preferences.getStatus` 显示保存状态。`ready` 表示正常，`memory-only`
  表示浏览器存储不可用，`invalid` 表示损坏数据已回退到默认值，
  `unsupported` 表示版本不支持，原配置不会被覆盖。
