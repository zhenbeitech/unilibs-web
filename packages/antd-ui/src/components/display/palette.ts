/** Airy theme. Keep CSS chart tokens aligned with the chart palette. */
export const SAMPLED = {
  /** 品牌主色（CTA/关键数字/图表主线） */
  primary: '#ff3b5c',
  /** 图表绿 = success（趋势图第二线，tailwind emerald-500） */
  success: '#10b981',
  /** 主文字（KPI 大数、标题，近纯黑） */
  textPrimary: '#0b0f14',
  /** 次文字（说明、标签） */
  textSecondary: '#6b7280',
  /** 画布（卡片之外的内容区背景） */
  canvas: '#fafbfc',
  /** 边框/分隔（极浅，能不用就不用） */
  border: '#eff1f5',
  /** 信息标签浅底（「品类词」等分类 pill） */
  tagBlueBg: '#e6f4ff',
} as const;

/**
 * 图表色板（明快主题的唯一 TS 来源；1=主色红 2=绿 3=蓝 4=橙 5=紫）
 *
 * @description
 * 消费方：echarts 主题模块（display-charts/airy-theme.ts）的
 * registerTheme 色板。themes/airy.css 的 `--chart-1..5` 是同一份
 * 色板的 CSS 映射——CSS 无法 import TS，两处同值同序、禁止各自改值（改动时
 * 以本文件为源，CSS 跟随）。
 */
export const CHART_PALETTE = [SAMPLED.primary, SAMPLED.success, '#3b82f6', '#f59e0b', '#8b5cf6'] as const;
