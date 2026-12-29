# @zhenbei/unilibs-portal-kit

C 端（Taro H5 + weapp 双目标）微型应用基座。零第三方依赖（weapp 主包体积红线），
2026-10-07 自宿主应用机制层上移（结构/取值分层：机制进本包，
主题取值/灰阶/调色板等产品资产永远留守宿主）。

## 能力面（子路径 exports）

| 子路径 | 内容 |
|---|---|
| `./mini` | 自绘基础组件：Button / Checkbox / Dialog / Popup / Skeleton + useOverlayTransition（弹层进出场状态机） |
| `./theme` | 多主题 CSS 变量运行时工厂 `createCssVarThemeSystem`（ThemeProvider / ThemePageMeta / useThemeKey / 持久化 store / varStyle·pageStyle 派生） |
| `./store` | 零依赖 store：createStore / createPersistStore（{version, state} 包装 + 版本迁移 + 150ms 防抖）/ useStore |
| `./request` | 轻数据获取 useRequest（刻意不引 react-query） |
| `./lifecycle` | 页面生命周期缝：usePageShow / usePageHide / usePageLifecycle |
| `./portal.css` | mini 组件支撑样式（.pk-btn/.pk-spinner/.pk-pulse/.pk-shake + 关键帧） |

## 消费契约（宿主两行接入）

组件源码在宿主 Tailwind 扫描根之外（跨仓 workspace 吸收 = 硬约束 B：oxide 对
node_modules/跨根路径静默忽略），**工具类必须由宿主 @source inline 声明候选**，
宿主 @theme 映射（gray remap / rem2rpx）全部原生生效。宿主样式入口（app.css）
加两行：

```css
@import '@zhenbei/unilibs-portal-kit/portal.css';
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
import { createCssVarThemeSystem } from '@zhenbei/unilibs-portal-kit/theme';

const system = createCssVarThemeSystem({
  keys: THEME_KEYS,            // 宿主主题键白名单
  defaultKey: 'classic',
  storageKey: 'theme',
  version: 2,
  migrate: (legacy) => /* 旧记录折算 */,
  tokens: THEME_TOKENS,        // JS 通道镜像（canvas/原生 tabBar/导航栏）
  cssVars: THEME_CSS_VARS,     // CSS 变量整表（weapp 内联串数据源）
});
export const { ThemeProvider, ThemePageMeta, useThemeKey, setTheme, ... } = system;
```

CSS 侧正本留守宿主 app.css（`:root, page` 默认块 + `.theme-*` / `html[data-theme]`
覆盖块），与 cssVars 整表改值须同批。weapp 页面配置需 `enablePageMeta: true`
（ThemePageMeta 的页面根通道）。

## 虚拟模块

源码 import `virtual:taro/api` / `virtual:taro/components`，由宿主 vite/vitest
alias 桥到 Taro 运行时（本包不装 @tarojs/*，包内 d.ts 仅供独立 typecheck）。
