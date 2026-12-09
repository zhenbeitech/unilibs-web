/**
 * 图表积木 barrel（明快主题 echarts 展示件 + 主题预设；2026-10-12 自家族 console 上移）
 *
 * @description
 * 走包根 './display-charts' 子路径导出（同 './echarts-chart' 例）：echarts 体重，
 * 不进包根 index，无图表宿主不进编译图。消费方（样张页、各分析页）统一走此出口。
 */
export * from './airy-theme';
export * from './donut-card';
export * from './radar-card';
export * from './trend-card';
