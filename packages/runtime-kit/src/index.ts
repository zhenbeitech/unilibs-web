/**
 * @zhenbei/unilibs-runtime-kit —— 控制台运行时机制层
 * （access / navigation / logger / auth / feedback / query / telemetry / plugin / preferences / stores）
 *
 * 分层契约（2026-09-16，接口优先）：
 * - `./contracts` 类型与常量（CurrentUserResp/Menu/RouteMetadata 等）+ 端口定义
 * - 本包各域是「吃端口的通用算法」：access/navigation/logger 逐域端口化
 *   （SessionPort/RouteAccessPort/MenuIconPort/registerAuthSessionClear），
 *   auth/feedback/query/telemetry/plugin 两仓逐字同源整体随迁，
 *   preferences 机制随迁 + 产品主题经 createThemeProvider 工厂注入
 * - 宿主应用 runtime 持有：端口实现与产品数据（图标集、路由目录、
 *   动作权限码目录、token 键名、主题 tokens/主色、存储键名）
 * - 依赖方向永远宿主 → 接口；本包不 import 任何宿主包
 *
 * 发行形态（2026-10-12）：exports 只留本口单入口，全部符号扁平导出，
 * 子路径已退役——宿主预打包按 specifier 收录，单口之后收录差异在包内
 * 再无作用面，「同文件双模块实例 → React Context 分裂」失去前提；
 * 根入口由应用构建工具解析。
 */
export * from './contracts/index';
export * from './access/index';
export * from './auth/index';
export * from './feedback/index';
export * from './logger/index';
export * from './navigation/index';
export * from './plugin/index';
export * from './preferences/index';
export * from './query/index';
export * from './telemetry/index';
export * from './stores/index';
