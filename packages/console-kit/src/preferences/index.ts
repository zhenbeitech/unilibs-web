/**
 * @zhenbei/unilibs-console-kit · preferences —— 偏好设置机制层
 *
 * 共享偏好类型、存储工厂、主题 Provider 工厂、
 * DOM 同步与 design token hooks。产品主题文件（*-theme.ts 的 tokens/算法/主色）
 * 留宿主，经工厂注入。
 */
export * from './dom-sync';
export * from './profile-serialization';
export * from './schema';
export * from './storage';
export * from './theme-config';
export * from './theme-packs';
export * from './theme-provider';
export * from './use-design-tokens';
export * from './console-preferences';
