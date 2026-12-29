# @zhenbei/unilibs-form-renderer

FSML 表单 React 渲染器：把 FSML 表单 JSON 渲染为可交互的 React 表单。

## 核心导出

- `FormRenderer`：表单渲染组件（`FormRendererProps`）；
- `FormFieldRenderer`：字段渲染端口（宿主可替换字段实现）。

## 最小用法

```tsx
import { FormRenderer } from '@zhenbei/unilibs-form-renderer';

<FormRenderer form={formJson} onSubmit={(values) => { /* ... */ }} />
```

表单协议与提交校验见 `@zhenbei/unilibs-form-schema`。
