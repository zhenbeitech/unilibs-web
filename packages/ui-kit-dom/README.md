# @zhenbei/unilibs-ui-kit-dom

DOM 阵营形态层：实现 `UiKit` 契约的 DOM 版组件集。

## 核心导出

- `createDomKit`：DOM 形态 `UiKit` 工厂；
- `domComponents`：`bindComponents(createDomKit())` 产物（开箱即用组件集）。

## 最小用法

```tsx
import { domComponents } from '@zhenbei/unilibs-ui-kit-dom';

const { EmptyState, StatusTag } = domComponents;
```

组合契约见 `@zhenbei/unilibs-ui-kit-core`。
