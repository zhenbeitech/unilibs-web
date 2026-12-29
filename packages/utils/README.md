# @zhenbei/unilibs-utils

isomorphic 工具层（22 域纯函数/工具）：家族最底层，被所有 kit 与宿主应用复用。
最底层纯净性——禁 UI 库依赖（node 环境可加载），react 仅限 hooks。

## 核心导出

- `cn`：类名合并；
- `buildRsqlFilter` / `buildRsqlSort` / `proTableToStandardParams`：RSQL 查询构造；
- `createLogger` / `createCategoryLogger`：轻量 logger；
- safe-storage / transformers（snake↔camel）/ layout / layout-store / role / clipboard /
  route-metadata / tenant-context 等域。

## 最小用法

```ts
import { cn } from '@zhenbei/unilibs-utils';
import { buildRsqlFilter } from '@zhenbei/unilibs-utils';

const cls = cn('a', condition && 'b');
const filter = buildRsqlFilter({ status: 'active' });
```
