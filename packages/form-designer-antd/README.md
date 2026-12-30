# @zhenbei/unilibs-form-designer-antd

FSML 可选 AntD 表单设计器：可视化编排 FSML 表单 JSON（消费方按需安装）。

## 核心导出

- `FsmlFormDesigner`：设计器组件（产出/编辑 FSML 表单 JSON）。

## 最小用法

```tsx
import { FsmlFormDesigner } from '@zhenbei/unilibs-form-designer-antd';

<FsmlFormDesigner value={formJson} onChange={setFormJson} />
```

表单协议见 `@zhenbei/unilibs-form-schema`，运行时渲染见 `@zhenbei/unilibs-form-renderer`。
