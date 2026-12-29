/**
 * 趋势折线卡：echarts 多线折线（theme.md §五 T3-2）
 *
 * @description
 * 概览/竞品对比/引用占比/口碑趋势四页复用（参数：线数）。主题走 option 通道：
 * EchartsChart（@zhenbei/unilibs-ui-kit-antd/echarts-chart）不持 theme 参数
 * （EchartsChartProps 仅 option/height/notMerge），故 AIRY_ECHARTS_THEME
 * 的 option 同构键（color/legend/tooltip）直接并入 option，line 系列默认键
 * （圆点 + 细线）并入每条 series，categoryAxis/valueAxis 浅网格并入坐标轴——
 * registerTheme 通道（echarts.init(dom, name)）在 EchartsChart 封装下不生效，
 * 这些键写进 option 顶层无效（见 airy-theme.ts 头注）。
 */

import { Card } from 'antd';

import { EchartsChart } from '../echarts-chart';
import type { EChartsOption, LineSeriesOption } from 'echarts';

import { AIRY_ECHARTS_THEME } from './airy-theme';

export interface TrendSeries {
  /** 线名（图例/tooltip 用） */
  name: string;
  /** 值序列（按下标对应 xLabels） */
  data: number[];
  /** 线色：缺省吃主题色板（--chart-1..5 同源次序，画布取不到 CSS 变量） */
  color?: string;
}

export interface TrendCardProps {
  /** 卡片标题（不传则无标题行） */
  title?: string;
  /** x 轴类目标签 */
  xLabels: string[];
  /** 线序列（多线折线） */
  series: TrendSeries[];
  /** 图表高（px），默认 300 */
  height?: number;
}

/** 趋势折线卡：细线 + 圆点 + 浅网格 + 底部小图例（theme.md §一.2 第 5 条）。 */
export function TrendCard({ title, xLabels, series, height = 300 }: TrendCardProps) {
  const hasLegend = series.length > 1;

  const option: EChartsOption = {
    color: [...AIRY_ECHARTS_THEME.color],

    // 底部小图例：单线无线名可辨，不出图例
    ...(hasLegend
      ? {
          legend: {
            ...AIRY_ECHARTS_THEME.legend,
            icon: 'circle',
            itemWidth: 8,
            itemHeight: 8,
            bottom: 0,
            left: 'center',
          },
        }
      : {}),

    tooltip: {
      ...AIRY_ECHARTS_THEME.tooltip,
      trigger: 'axis',
    },

    grid: { left: 48, right: 16, top: 24, bottom: hasLegend ? 44 : 24 },

    xAxis: {
      type: 'category',
      data: xLabels,
      axisLine: AIRY_ECHARTS_THEME.categoryAxis.axisLine,
      splitLine: AIRY_ECHARTS_THEME.categoryAxis.splitLine,
    },

    yAxis: {
      type: 'value',
      axisLine: AIRY_ECHARTS_THEME.valueAxis.axisLine,
      splitLine: AIRY_ECHARTS_THEME.valueAxis.splitLine,
    },

    series: series.map((item): LineSeriesOption => ({
      name: item.name,
      type: 'line',
      data: item.data,
      ...(item.color ? { color: item.color } : {}),
      // 主题 line 默认键：圆点 + 细线（registerTheme 通道外按 option 通道并入）
      symbol: AIRY_ECHARTS_THEME.line.symbol,
      lineStyle: { ...AIRY_ECHARTS_THEME.line.lineStyle },
    })),
  };

  return (
    <Card title={title}>
      <EchartsChart option={option} height={height} />
    </Card>
  );
}
