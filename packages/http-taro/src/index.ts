/**
 * @zhenbei/unilibs-http-taro —— HttpAdapter 的 Taro 平台实现（http 的平台伴随包，对齐 ui-kit-antd/ui-kit-taro 先例）
 *
 * 平台归属纪律（2026-10-12 定）：包的分组单位是运行平台，不是库。ky/fetch/sse/
 * local-token-storage 依赖在所有宿主自洽解析（npm 包 / 浏览器标准 API），留 http
 * 根入口；taro 实现依赖 virtual:taro/api（仅 Taro 编译工具链存在的虚拟模块），归本包
 * ——web 宿主不安装即图里物理无 taro，无需桩与 alias。
 *
 * - TaroHttpAdapter：Taro.request 适配（401 单飞刷新 + hooks 映射，契约同 ky/fetch）
 * - TaroTokenStorage：Taro 存储层 token 存取（键名构造注入，C 端单 token 语义）
 *
 * virtual:taro/api 编译期类型随包发行（src/taro-api.d.ts，环境 declare module），
 * 运行期实现由 Taro 宿主构建插件提供。
 */

export * from './taro-adapter';
export * from './taro-token-storage';
