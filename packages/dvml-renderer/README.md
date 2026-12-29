# @zhenbei/unilibs-dvml-renderer

DVML React 渲染器：把 DVML 页面 JSON 渲染为 React 组件树。

## 核心导出

- `DvmlPageRenderer` / `NodeRenderer`：页面与节点渲染；
- `parseDvmlPage` / `UnknownNode`：解析与未知节点兜底；
- `registerRuntimeMaterials` / `registerTemplateMaterials` / `clearRuntimeMaterials`：运行时物料注入；
- `useDvmlData` / `toDvmlDataError`：数据通道；
- `px` / `resolveValue` / `styleToCss`：样式工具。

## 最小用法

```tsx
import { DvmlPageRenderer, parseDvmlPage } from '@zhenbei/unilibs-dvml-renderer';

const page = parseDvmlPage(pageJson);
<DvmlPageRenderer page={page} />
```

协议与校验见 `@zhenbei/unilibs-dvml-schema`、`@zhenbei/unilibs-dvml-core`。
