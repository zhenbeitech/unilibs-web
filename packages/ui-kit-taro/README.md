# @zhenbei/unilibs-ui-kit-taro

Taro 阵营形态层：实现 `UiKit` 契约的 Taro 版组件集（H5 / weapp 双目标）。

## 核心导出

- `createTaroKit`：Taro 形态 `UiKit` 工厂；
- `taroComponents`：`bindComponents(createTaroKit())` 产物（开箱即用组件集）。

## 最小用法

```tsx
import { taroComponents } from '@zhenbei/unilibs-ui-kit-taro';

const { EmptyState, StatusTag } = taroComponents;
```

组合契约见 `@zhenbei/unilibs-ui-kit-core`。
