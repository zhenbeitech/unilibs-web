/**
 * Page Patterns
 *
 * @description
 * 页面模式组件统一导出
 *
 * @patterns
 * - PageContainer: 标准页面容器
 * - DetailPageShell: 详情页壳层（带侧边导航）
 * - FormPageShell: 表单页壳层（带面包屑和返回按钮）
 * - ContentSurface: 内容表面
 *
 * @usage
 * ```tsx
 * // 标准列表页
 * import { PageContainer } from '@/ui/patterns/page-patterns';
 *
 * // 详情页（带导航）
 * import { DetailPageShell } from '@/ui/patterns/page-patterns';
 *
 * // 表单页
 * import { FormPageShell } from '@/ui/patterns/page-patterns';
 * ```
 */

// 标准页面容器
export { PageContainer } from './page-container';
export type { PageContainerProps } from '@ant-design/pro-components';

// 详情页壳层
export { DetailPageShell } from './page-container';
export type { DetailPageShellProps } from './page-container';

// 表单页壳层
export { FormPageShell } from './form-page-shell';
export type { FormPageShellProps, BreadcrumbItem } from './form-page-shell';

// 内容表面
export { ContentSurface } from './page-container';
export type { ContentSurfaceProps } from './page-container';

// 详情页导航 Hook
export { useDetailPageNavigation } from './page-container';
