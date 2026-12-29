# @zhenbei/unilibs-ai-assistant-react

AI 助手 React 绑定层：把 `@zhenbei/unilibs-ai-assistant-core` 的机制包成 Provider 与组件。

## 核心导出

- `AiAssistantProvider` / `useAiAssistant` / `useAiStream`：会话上下文与流式消费；
- `AiSelectionToolbar`：划词工具条；
- `AiResultCard`、`AiCommandPalette`、`AiPageBall`、`AiFieldDot`：交互件；
- `registerPageContext` / `currentPageContext`：页面上下文登记。

## 最小用法

```tsx
import { AiAssistantProvider } from '@zhenbei/unilibs-ai-assistant-react';

<AiAssistantProvider config={/* 宿主注入 */}>{children}</AiAssistantProvider>
```
