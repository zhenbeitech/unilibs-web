# @zhenbei/unilibs-portal-kit

Portal 是面向用户的前台应用。官网、客户自助服务、商城和内容社区都可采用
[Portal 通用原则](https://github.com/zhenbeitech/unilibs-web/blob/main/designs/portal/DESIGN.md)。
源码在 `designs/portal/`，安装包中附有通用原则的副本。产品可另选一份视觉指南。
纯静态网站也可以直接使用指南。

## 一套业务代码，多种构建目标

普通 React 应用可以直接使用本包。Taro 项目可在同一代码库中加入
`@zhenbei/unilibs-taro-kit`，生成 H5 与微信小程序。页面和状态保持一致，
浏览器端按宽度适配桌面和手机。路由来源、原生事件和控件由技术适配层处理。

| 能力 | 导出 |
|---|---|
| 异步数据 | `useRequest`，接收宿主提供的异步函数 |
| 状态 | `createStore`、`useStore`、`createPersistStore` |
| 主题 | `createThemeSystem`，管理键名、回退、持久化和令牌选择 |
| 过渡 | `useOverlayTransition`、`OVERLAY_ANIM_MS`，管理挂载和进出场时机 |

```ts
import { createPersistStore, createThemeSystem } from '@zhenbei/unilibs-portal-kit';

const preferences = createPersistStore({
  key: 'catalog-view',
  version: 1,
  initial: { compact: false },
});

const theme = createThemeSystem({
  keys: ['day', 'night'] as const,
  defaultKey: 'day',
  storageKey: 'appearance',
  version: 1,
  tokens: { day: { paper: '#ffffff' }, night: { paper: '#141414' } },
});
```

浏览器默认使用 localStorage。可传入带 `read(key)` 和 `write(key, value)`
的 `storage`。写入值是 `{ version, state }` 对象，适配器负责序列化。
创建时读取，写入防抖 150 ms。存储不可用时保留内存状态。
可选的 `migrate(legacy, fromVersion)` 处理升级，未带版本的旧值按版本 0 传入。

服务端渲染时每个请求单独创建状态仓库。持久化仓库的 `useStore` 用 `initial`
作为服务端和浏览器水合时的首屏快照，随后显示本地偏好。两端传入相同的
初始值。`getState()` 提供当前值，适用于事件处理等非渲染场景。

## 原有 Taro 工程的迁移

- 继续从本包导入请求和通用状态。原来的 `createPersistStore` 若使用 Taro
  存储，请改从 `@zhenbei/unilibs-taro-kit` 导入 `createTaroPersistStore`，
  或将该包的 `taroStorage` 注入本包的 `storage`。沿用原有键名和版本。
- 从 `@zhenbei/unilibs-taro-kit` 导入生命周期、路由参数、控件以及
  `createCssVarThemeSystem`。样式入口改为 `@zhenbei/unilibs-taro-kit/portal.css`。
- 保留宿主的主题值、Tailwind 工具类声明和 `virtual:taro/*` 构建配置。
  通用 React 工程可以单独安装 Portal Kit，无需配置 Taro 模块。
