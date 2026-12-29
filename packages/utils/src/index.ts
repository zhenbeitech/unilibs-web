// @zhenbei/unilibs-utils - 跨仓共享纯函数/工具层（2026-09-16 整合）
// utils 是家族最底层：零宿主耦合（layering.test.ts 可执行守护），宿主差异走参数注入。

// 框架级工具
export * from './layout';
export * from './layout-store';
export * from './logger';
export * from './navigation';
export * from './plugin';
export * from './store-utils';

// 偏好设置域（runtime 侧 schema 的轻量镜像，见文件头说明）
export * from './preferences';

// 辅助工具
export * from './clipboard';
export * from './data-access';
export * from './empty';
export * from './role';
export * from './rsql';
export * from './tenant-context';
export * from './transformers';
export * from './utils';

// 错误层级：ApiError 根入口权威归 request 域（HTTP payload 语义，http 包与消费方
// api-client 的正本），errors 版（AppError 层级）不再并入根入口，类保留在模块内
export { AppError, ValidationError, NetworkError, type ErrorHandlerConfig } from './errors';

// HTTP 基础设施域 + Query 缓存域 + 安全存储域（2026-10-12 全家族单一导出：原子路径口退役，并入根入口）
export * from './request';
export * from './query';
export * from './safe-storage';

// 路由元数据域（同日并入）：与 navigation 存在三个同名助手
// （generatePageTitle / batchGeneratePageTitles / generateBreadcrumbs——两处是签名不同的
// 独立实现），navigation 为根入口权威版本；route-metadata 的注册表主体全量并入，
// 仅这三个撞名不导出（其实现仍随源码在库，需要时具名另起）。
export {
  routeMetadataRegistry,
  registerRouteMetadata,
  batchRegisterRouteMetadata,
  getRouteMetadata,
  getAllRouteMetadata,
  hasRouteMetadata,
  checkRouteAccess,
  getRouteCacheConfig,
  shouldRouteReload,
  initializeRouteMetadata,
} from './route-metadata';

// 表格数据工具（同日并入）：safeTableData 与 data-access 版签名不同
// （Array 直入 vs {records} 包装），为不占用根入口权威名，整域以命名空间暴露
export * as tableData from './table-data';
