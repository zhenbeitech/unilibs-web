/**
 * @zhenbei/unilibs-console-kit · nav —— 导航外壳契约域（2026-09-24 console 多导航布局设计）
 *
 * 契约/注册器/五 shell/NavMenu 原语/selection 辅助单一出口；宿主只认契约与
 * NavLayoutMode 枚举（@zhenbei/unilibs-web-utils），经 createNavLayoutRegistry 统一注册，
 * 禁止绕过契约直接渲染某 shell（设计 §十二.5）。
 */
export * from './contracts';
export * from './selection';
export * from './registry';
export * from './nav-menu';
export * from './shell-shared';
export * from './classic-nav-shell';
export * from './mixed-nav-shell';
export * from './top-nav-shell';
export * from './rail-nav-shell';
export * from './workspace-nav-shell';
export * from './builtin-nav-layouts';
export * from './nav-layout-previews';
// 壳件槽位件（2026-10-07 三仓 console 壳件上移）：brand 槽工厂 / fallback 槽 / 菜单适配器工厂
export * from './nav-status';
export * from './nav-brand';
export * from './nav-tree';
export * from './primitives/shell-primitives';
export * from './console-shell';
export * from './supabase-studio-shell';
