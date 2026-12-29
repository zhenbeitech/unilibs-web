# @zhenbei/unilibs-http-taro

`HttpAdapter` 的 Taro 平台实现：`TaroHttpAdapter`（Taro.request 适配）+ `TaroTokenStorage`
（Taro 存储 token 层）。依赖 `virtual:taro/api`（Taro 编译器虚拟模块，由 Taro 宿主构建
插件提供真实现）——仅 Taro 宿主安装，web 宿主无需感知。

## 核心导出

- `TaroHttpAdapter`：基于 `Taro.request` 的 `HttpAdapter` 实现；
- `TaroTokenStorage`：Taro storage token 层（键名经构造参数注入）。

## 最小用法

```ts
import { TaroHttpAdapter, TaroTokenStorage } from '@zhenbei/unilibs-http-taro';

const storage = new TaroTokenStorage({ accessTokenKey: 'app_access', refreshTokenKey: 'app_refresh' });
const adapter = new TaroHttpAdapter();
```
