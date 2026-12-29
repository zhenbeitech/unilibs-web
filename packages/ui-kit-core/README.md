# @zhenbei/unilibs-ui-kit-core

kit 链核心层：阵营无关的基础组件与 `UiKit` 组合契约（DOM 轨 / Taro 轨共用的机制面）。

## 核心导出

- `bindComponents(kit)`：把 `UiKit` 形态实现绑定为组件集；
- `EmptyState` / `StatusTag` / `SectionHeader` / `createStatusTag`：阵营无关基础件（经 kit 注入实现）。

## 最小用法

```ts
import { bindComponents } from '@zhenbei/unilibs-ui-kit-core';
import { createDomKit } from '@zhenbei/unilibs-ui-kit-dom';

const components = bindComponents(createDomKit());
```

形态实现见 `@zhenbei/unilibs-ui-kit-dom`（DOM）与 `@zhenbei/unilibs-ui-kit-taro`（Taro）。
