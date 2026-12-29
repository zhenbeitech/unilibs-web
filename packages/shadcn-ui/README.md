# @zhenbei/unilibs-shadcn-ui —— shadcn/ui 基础件共享包

> shadcn/ui + Tailwind CSS 应用共用的**无业务 UI 基础件**。
> 姊妹包：`packages/ui-kit-antd`（AntD 阵营，console 用）。两者平行，不混用。
>
> **原语基线：Base UI**（`@base-ui/react`）——对齐 shadcn 官方
> 2026-07 起「Base UI 为新项目默认」。相对旧 Radix 版的两点语义差异：
>
> 1. `asChild` → **`render={<El />}`** prop（useRender 模式）；
> 2. `DropdownMenuLabel` 是 GroupLabel 封装，**必须包在 `DropdownMenuGroup` 内**。

## 收录边界

- ✅ 收：shadcn 形制基础件（button/card/sidebar/dialog…）、`cn`、无业务 hook（use-mobile）
- ❌ 不收：import 了业务 API / 领域类型的组件（如 agent-process、work-stream 这类业务件）——留在各 App

判据：组件是否引用 `@/api/*` 或业务模型。引用了就不进包。

## 用法（App 侧三件事）

```jsonc
// apps/<你的应用>/package.json
"dependencies": { "@zhenbei/unilibs-shadcn-ui": "workspace:*" }
```

```css
/* apps/<你的应用>/src/styles.css —— 必须，否则 Tailwind 4 不扫 workspace 包，类不生成 */
@source '../../../packages/ui/src';
```

```tsx
import { Button, Sidebar } from '@zhenbei/unilibs-shadcn-ui';
```

组件只含语义槽位（`bg-primary` 等），**颜色取值由各 App 自己的令牌文件决定**
（契约：shadcn 主题令牌词汇表，见 `src/styles.css` 头注）。

## 加新组件

```bash
cd packages/shadcn-ui && npx shadcn add <component>
```

CLI 按本包 components.json 的别名生成 `@zhenbei/unilibs-shadcn-ui/...` 自引用导入，无需手工改路径；
若组件需要新 CSS 变量，会写入 `src/styles.css` 骨架——记得按契约同步流程补进各 App。
加完更新 `src/index.ts` 的 re-export，并跑一次使用方 typecheck。
