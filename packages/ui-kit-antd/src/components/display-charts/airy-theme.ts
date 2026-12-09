/**
 * echarts「明快」主题预设：import 即 registerTheme 一份全局主题，供
 * echarts.init(dom, AIRY_ECHARTS_THEME_NAME) 按名取用。设计值全部来自
 * docs/shengliang-geo/theme.md §一（采样色板）与 §五 T3（图表积木考评），并与
 * src/themes/airy.css 的 --chart-1..5 同源同序——两处禁止各自改值。
 */

import { registerTheme } from 'echarts';

// 深路径直引 palette.ts（不经 display 桶）——图表卡经桶引本模块，走桶会成环
import { CHART_PALETTE } from '../display/palette';

/** 主题名常量：init 按名取主题用，避免魔法字符串散落各处。 */
export const AIRY_ECHARTS_THEME_NAME = 'unilibs-airy';

/**
 * 主题对象（echarts theme JSON 形状，不是 option 形状；`as const` 仅为类型级
 * 收紧——字面量类型可被 echarts option 的 SymbolType 等窄类型直接接受，不改变
 * 运行时值，两处同源不变）：
 * - color/legend/tooltip 与 option 同构，可以直接并入 EchartsChart 的 option；
 * - line/pie/radar 是系列类型默认键（合并进每个对应 series）、categoryAxis/valueAxis
 *   是坐标轴默认键——这些键只在 registerTheme 通道生效，写进 option 顶层无效。
 */
export const AIRY_ECHARTS_THEME = {
  /* 色板：1=主色红 2=绿 3=蓝 4=橙 5=紫——唯一来源 display/palette.ts CHART_PALETTE */
  color: [...CHART_PALETTE],

  /* 折线：width 2 + 圆点（theme.md §一.2 第 5 条「细线 + 圆点」） */
  line: {
    symbol: 'circle',
    lineStyle: {
      width: 2,
    },
  },

  /* 环形：['58%','78%'] 空心（theme.md §五 T3 份额环形卡） */
  pie: {
    radius: ['58%', '78%'],
  },

  /* 雷达：浅填充（theme.md §五 T3 雷达卡）；坐标描边与直角坐标同浅灰标准 */
  radar: {
    areaStyle: {
      opacity: 0.15,
    },
    axisLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
    splitLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
  },

  /* 直角坐标轴：splitLine/axisLine 浅灰（theme.md §一.2「无重网格」的轻网格） */
  categoryAxis: {
    axisLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
    splitLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
  },

  valueAxis: {
    axisLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
    splitLine: {
      lineStyle: {
        color: '#eef0f3',
      },
    },
  },

  /* 图例：灰小字（theme.md §一 次文字 #6b7280 = tailwind gray-500） */
  legend: {
    textStyle: {
      color: '#6b7280',
      fontSize: 12,
    },
  },

  /* tooltip：白底浅阴影圆角（去默认描边、文字近黑才成立；阴影压着主题层
     --ant-box-shadow 的浅阴影语法走，不另造一套） */
  tooltip: {
    backgroundColor: '#ffffff',
    borderWidth: 0,
    borderRadius: 8,
    textStyle: {
      color: '#0b0f14',
    },
    extraCssText: 'box-shadow: 0 2px 8px -2px rgba(16, 24, 40, 0.08);',
  },
} as const;

/* import 即注册：ES 模块副作用一次执行；registerTheme 按名覆盖写入
   themeStorage（echarts 5.6 lib/core/echarts.js registerTheme），重复 import
   或 HMR 重放天然幂等，无需自守卫。 */
registerTheme(AIRY_ECHARTS_THEME_NAME, AIRY_ECHARTS_THEME);
