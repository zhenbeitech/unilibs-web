/**
 * 份额环形卡：echarts donut + 右侧小字图例（theme.md §五 T3-3）
 *
 * @description
 * 声量份额/引用分类两处复用。主题走 option 通道：EchartsChart
 * （@zhenbei/unilibs-ui-kit-antd/echarts-chart）不持 theme 参数，AIRY_ECHARTS_THEME
 * 的 option 同构键（color/legend/tooltip）并入 option，pie 系列默认键（空心
 * ['58%','78%']）并入 series——registerTheme 通道在 EchartsChart 封装下不生效
 * （见 airy-theme.ts 头注）。环偏左给右侧竖排图例让位，环心可挂一份额大数。
 */

import { Card } from 'antd';

import { EchartsChart } from '../echarts-chart';
import type { EChartsOption, PieSeriesOption } from 'echarts';

import { SAMPLED } from '../display/palette';
import { AIRY_ECHARTS_THEME } from './airy-theme';

export interface DonutDatum {
  /** 扇区名（图例/tooltip 用） */
  name: string;
  value: number;
  /** 扇区色：缺省吃主题色板（--chart-1..5 同源次序，画布取不到 CSS 变量） */
  color?: string;
}

export interface DonutCardProps {
  /** 卡片标题（不传则无标题行） */
  title?: string;
  /** 扇区数据（按传入顺序吃色板） */
  data: DonutDatum[];
  /** 环心文案（如 "28%"）：不传则环心留白 */
  centerLabel?: string;
  /** 图表高（px），默认 300 */
  height?: number;
}

/** 环心横向锚点：与 series.center 的环心 x 对齐（title 以此为 textAlign 锚） */
const DONUT_CENTER_X = '36%';

/** 份额环形卡：环心可选份额大数 + 右侧小字图例。 */
export function DonutCard({ title, data, centerLabel, height = 300 }: DonutCardProps) {
  const series: PieSeriesOption[] = [
    {
      type: 'pie',
      // 主题 pie 默认键：空心 ['58%','78%']（registerTheme 通道外按 option 通道并入）
      radius: [...AIRY_ECHARTS_THEME.pie.radius],
      center: [DONUT_CENTER_X, '50%'],
      data: data.map((item) => ({
        name: item.name,
        value: item.value,
        ...(item.color ? { itemStyle: { color: item.color } } : {}),
      })),
      label: { show: false },
      labelLine: { show: false },
    },
  ];

  const option: EChartsOption = {
    color: [...AIRY_ECHARTS_THEME.color],

    legend: {
      ...AIRY_ECHARTS_THEME.legend,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      orient: 'vertical',
      right: 0,
      top: 'middle',
    },

    tooltip: {
      ...AIRY_ECHARTS_THEME.tooltip,
      trigger: 'item',
    },

    // 环心文案：份额大数（近黑加粗，对齐 KPI 数字语法 §一.4）
    ...(centerLabel
      ? {
          title: {
            text: centerLabel,
            left: DONUT_CENTER_X,
            top: 'middle',
            textAlign: 'center',
            textVerticalAlign: 'middle',
            textStyle: { fontSize: 20, fontWeight: 600, color: SAMPLED.textPrimary },
          },
        }
      : {}),

    series,
  };

  return (
    <Card title={title}>
      <EchartsChart option={option} height={height} />
    </Card>
  );
}
