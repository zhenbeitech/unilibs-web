/**
 * 雷达卡：echarts 五维浅填充（theme.md §五 T3-4，「一个 option 的事」）
 *
 * @description
 * 各平台可见度等 N 维对比复用。主题走 option 通道：EchartsChart
 * （@zhenbei/unilibs-ui-kit-antd/echarts-chart）不持 theme 参数，AIRY_ECHARTS_THEME
 * 的 option 同构键（color/legend/tooltip）并入 option，radar 键拆两半——浅填充
 * （areaStyle）并入每条 series、坐标描边（axisLine/splitLine）并入 radar 坐标——
 * registerTheme 通道在 EchartsChart 封装下不生效（见 airy-theme.ts 头注）。
 */

import { Card } from 'antd';

import { EchartsChart } from '../echarts-chart';
import type { EChartsOption, RadarSeriesOption } from 'echarts';

import { SAMPLED } from '../display/palette';
import { AIRY_ECHARTS_THEME } from './airy-theme';

export interface RadarIndicator {
  /** 维度名（如平台名） */
  name: string;
  /** 维度上限（决定雷达网格外圈） */
  max: number;
}

export interface RadarSeriesItem {
  /** 多边形名（图例/tooltip 用） */
  name: string;
  /** 各维度取值（按下标对应 indicators） */
  values: number[];
  /** 多边形色：缺省吃主题色板（--chart-1..5 同源次序，画布取不到 CSS 变量） */
  color?: string;
}

export interface RadarCardProps {
  /** 卡片标题（不传则无标题行） */
  title?: string;
  /** 维度集合（按传入顺序排布） */
  indicators: RadarIndicator[];
  /** 多边形序列（多系列叠加对比） */
  series: RadarSeriesItem[];
  /** 图表高（px），默认 300 */
  height?: number;
}

/** 雷达卡：五维浅填充 + 底部小字图例。 */
export function RadarCard({ title, indicators, series, height = 300 }: RadarCardProps) {
  const option: EChartsOption = {
    color: [...AIRY_ECHARTS_THEME.color],

    legend: {
      ...AIRY_ECHARTS_THEME.legend,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      bottom: 0,
      left: 'center',
    },

    tooltip: {
      ...AIRY_ECHARTS_THEME.tooltip,
      trigger: 'item',
    },

    radar: {
      indicator: indicators.map((indicator) => ({ name: indicator.name, max: indicator.max })),
      // 底部图例与维度名留位：雷达整体上移收半径
      center: ['50%', '46%'],
      radius: '62%',
      // 维度名灰小字（§一 次文字，画布取不到 CSS 变量走采样兜底）
      axisName: { color: SAMPLED.textSecondary, fontSize: 12 },
      // 主题 radar 坐标默认键：坐标描边/分隔线浅灰
      axisLine: AIRY_ECHARTS_THEME.radar.axisLine,
      splitLine: AIRY_ECHARTS_THEME.radar.splitLine,
    },

    series: series.map((item): RadarSeriesOption => ({
      type: 'radar',
      name: item.name,
      ...(item.color ? { color: item.color } : {}),
      data: [{ name: item.name, value: item.values }],
      // 主题 radar 默认键：浅填充（registerTheme 通道外按 option 通道并入）
      areaStyle: { ...AIRY_ECHARTS_THEME.radar.areaStyle },
    })),
  };

  return (
    <Card title={title}>
      <EchartsChart option={option} height={height} />
    </Card>
  );
}
