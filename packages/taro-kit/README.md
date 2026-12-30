# @zhenbei/unilibs-taro-kit

Taro 是技术选型。使用一套 React 页面与业务逻辑，分别构建 H5 和微信小程序。
浏览器目标可按可用宽度同时适配桌面与手机。产品视觉由宿主选择，
[跨端交互说明](INTEGRATION.md) 补充触控、安全区和原生组件的约束。

从包根导入以下能力。两个目标共用同一组导入。

| 能力 | 说明 |
|---|---|
| 页面 | `usePageShow`、`usePageHide`、`usePageLifecycle`、`useRouteParams` |
| 自绘控件 | `Button`、`Checkbox`、`Dialog`、`Popup`、`Skeleton` |
| 平台存储 | `taroStorage`、`createTaroPersistStore` 使用 Taro 同步存储，保留已有版本号、迁移逻辑和写入防抖 |
| 主题绑定 | `createCssVarThemeSystem` 把通用主题选择同步到 H5 根节点、微信页面和原生导航 |
| 样式 | `@zhenbei/unilibs-taro-kit/portal.css`，沿用 `--portal-*` 和 `.pk-*` |

请求状态、内存存储、通用主题选择与弹层过渡来自 `@zhenbei/unilibs-portal-kit`。
按需另用 `http-taro` 承载网络传输，或用 `taro-ui` 接入 NutUI 控件。
本包的自绘组件可独立于 NutUI 使用。

## 消费契约（宿主两行接入）

如果宿主使用 Tailwind，依赖包源码通常位于默认扫描范围之外。
在应用的 app.css 中导入支撑样式，并用 `@source inline` 声明组件使用的工具类。
保持宿主的主题映射和单位转换配置。

```css
@import '@zhenbei/unilibs-taro-kit/portal.css';
@source inline("pk-btn pk-spinner pk-pulse pk-shake m-0 p-0 p-5 p-6 p-8 px-3 px-4 px-5 mr-1.5 mt-2 mt-5 h-4 h-8 h-11 h-12 w-full w-3/5 max-w-[20rem] max-w-[18.75rem] h-[1.125rem] w-[1.125rem] fixed absolute inset-0 z-[90] bottom-0 left-0 right-0 flex inline-flex flex-col flex-1 items-center justify-center gap-2 gap-3 gap-2.5 box-border whitespace-nowrap font-medium font-semibold text-center leading-none leading-relaxed block text-xs text-sm text-base text-lg text-white text-gray-500 text-gray-700 text-gray-800 text-gray-900 text-portal-primary text-portal-warning bg-gray-100 bg-gray-200 bg-portal-primary bg-portal-warning bg-portal-card bg-transparent border border-0 border-gray-300 border-portal-primary border-portal-warning rounded opacity-60 opacity-100 opacity-0 scale-100 scale-90 translate-y-0 translate-y-full transition-opacity transition-transform transition-all duration-200 duration-300 ease-out pointer-events-none shrink-0 bg-black/50 active:opacity-70 active:opacity-80 after:hidden");
```

**改 mini 组件的 className 时必须同步改 @source inline 清单**（正本在本文件，
消费方复制），漏声明 = 该类静默消失（构建不报错）。weapp 产物抽查法：
`grep -o '\.pk-btn{[^}]*}' <dist>.wxss`。

## token 契约（宿主提供变量）

- `--portal-primary` / `--portal-warning` / `--portal-card` 等语义色（组件经
  `*-portal-*` 工具类消费，宿主 @theme inline 映射到自己的 token 正本）；
- gray 系（text-gray-* 等）经宿主 Tailwind 生成，宿主可整阶 remap 换肤；
- `--portal-btn-radius`（缺省 0.625rem）、`--portal-sheet-radius`（缺省 1rem）：
  组件形态 token，随主题覆盖。

## 主题工厂用法（宿主薄绑定层）

```ts
import { createCssVarThemeSystem } from '@zhenbei/unilibs-taro-kit';

const system = createCssVarThemeSystem({
  keys: THEME_KEYS,            // 宿主主题键白名单
  defaultKey: 'classic',
  storageKey: 'theme',
  version: 2,
  migrate: migrateTheme,
  tokens: THEME_TOKENS,        // JS 通道镜像（canvas/原生 tabBar/导航栏）
  cssVars: THEME_CSS_VARS,     // CSS 变量整表（weapp 内联串数据源）
});
export const { ThemeProvider, ThemePageMeta, useThemeKey, setTheme } = system;
```

CSS 侧正本留守宿主 app.css（`:root, page` 默认块 + `.theme-*` / `html[data-theme]`
覆盖块），与 cssVars 整表改值须同批。weapp 页面配置需 `enablePageMeta: true`
（ThemePageMeta 的页面根通道）。

## 虚拟模块

源码 import `virtual:taro/api` / `virtual:taro/components`，由宿主 vite/vitest
alias 桥到 Taro 运行时（本包不装 @tarojs/*，包内 d.ts 仅供独立 typecheck）。
