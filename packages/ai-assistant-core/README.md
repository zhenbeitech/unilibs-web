# @zhenbei/unilibs-ai-assistant-core

AI 助手交互内核（框架无关）：划词观测、浮层引擎、SSE 流式会话状态。

## 核心导出

- `createOverlayEngine`：浮层引擎（锚定 DOM、定位与生命周期）；
- 划词观测 observers（选区监听与派发）；
- SSE 流式会话解析（`AiStreamError` 等错误契约）；
- 会话 registry / diff / editor-adapters（编辑器适配缝）。

## 最小用法

```ts
import { createOverlayEngine } from '@zhenbei/unilibs-ai-assistant-core';

const engine = createOverlayEngine();
```

框架绑定见 `@zhenbei/unilibs-ai-assistant-react`。
