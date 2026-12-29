/**
 * 展示积木 barrel（明快主题展示件，theme.md §五 T3；2026-10-12 自家族 console 上移）
 *
 * @description
 * 展示积木经包根 index 再出口，宿主统一从 '@zhenbei/unilibs-ui-kit-antd' 引用，禁止深路径导入。
 * 导出面按「外部实际消费的符号」收缩，新增对外符号时在此登记。
 * 图表积木（TrendCard/DonutCard/RadarCard + echarts 主题预设）不在此桶——echarts 体重，
 * 走包根 './display-charts' 子路径（同 './echarts-chart' 例），无图表宿主不进编译图。
 */
export * from './bar-rank-card';
export * from './empty-state';
export * from './grouped-metric-table';
export * from './kpi-card';
export * from './palette';
export * from './stack-bar';
