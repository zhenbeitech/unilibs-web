# @zhenbei/unilibs-runtime-kit

React 运行时机制层：access / navigation / auth / feedback / query / preferences /
logger / plugin / telemetry / contracts——宿主实现端口，本包只定义与消费端口
（接口优先，零宿主业务耦合）。

## 核心导出

- `createQueryClientBootstrap`：QueryClient 引导骨架工厂（全局单例 + 错误处理 + 端口接线）；
- `createLocalStorageSessionStore` / `sessionPrefixKeys`：会话 token 存取（键名经 prefix 注入）；
- `canAccessRoute` / 路由访问检查：权限判定骨架；
- menu-tree / 路由元数据：菜单树构建与页面标题生成；
- preferences 域：主题/布局偏好 schema 与存储工厂。

## 最小用法

```tsx
import { createQueryClientBootstrap } from '@zhenbei/unilibs-runtime-kit';

export const { getGlobalQueryClient, getContext, Provider } = createQueryClientBootstrap({
  accessPort: { /* 宿主 token 判定与用户解析 */ },
});
```
