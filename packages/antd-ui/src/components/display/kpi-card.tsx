/**
 * KPI 统计卡：明快主题的核心数字积木（theme.md §一.4 / §五 T3-1）
 *
 * @description
 * 小灰标签 + ⓘ（tooltip）+ 超大加粗近黑数字（tabular-nums）+ 小单位 + 着色环比。
 * 数字是主角：字号走 tailwind text-3xl（设计语法 28-32px 档），近黑与灰阶引用
 * antd 文字变量（主色主题下自动跟随），圆角/内边距由 antd Card token 继承主题层，
 * 此处不写死像素。
 */

import type { ReactNode } from 'react';

import { DecreaseIcon, IncreaseIcon, InfoIcon, StableIcon } from '@zhenbei/unilibs-icons';
import { Card, Tooltip } from 'antd';

import { SAMPLED } from './palette';

/** 环比方向：up=较上期上升 / down=下降 / flat=持平 */
export type KpiTrendDirection = 'up' | 'down' | 'flat';

/** 环比：方向决定着色与箭头，text 是调用方已格式好的文案（如 "+5.2pp"、"持平"） */
export interface KpiTrend {
  direction: KpiTrendDirection;
  text: string;
}

export interface KpiCardProps {
  /** 指标名（小灰标签行） */
  label: string;
  /** 指标值：数值或已格式化字符串（如 "58.3"、"1,024"） */
  value: number | string;
  /** 单位（小字缀在数值后，如 %、名、次） */
  unit?: string;
  /** 指标口径说明：悬停 ⓘ 展示；不传则不渲染 ⓘ */
  tooltip?: string;
  /** 着色环比行：up→success 绿 / down→error 红 / flat→次级灰 */
  trend?: KpiTrend;
}

const TREND_COLOR: Record<KpiTrendDirection, string> = {
  up: `var(--ant-color-success, ${SAMPLED.success})`,
  // error 变量恒在（两主题都保留 #f24957 系）；兜底取采样主色（红系语义等价）
  down: `var(--ant-color-error, ${SAMPLED.primary})`,
  flat: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})`,
};

const TREND_ICON: Record<KpiTrendDirection, ReactNode> = {
  up: <IncreaseIcon aria-label='上升' />,
  down: <DecreaseIcon aria-label='下降' />,
  flat: <StableIcon aria-label='持平' />,
};

/** KPI 统计卡：概览指标格与各分析页头部通用。 */
export function KpiCard({ label, value, unit, tooltip, trend }: KpiCardProps) {
  return (
    <Card>
      <div className='flex items-center gap-1 text-sm' style={{ color: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})` }}>
        <span>{label}</span>
        {tooltip && (
          <Tooltip title={tooltip}>
            <InfoIcon aria-label='指标说明' style={{ color: `var(--ant-color-text-quaternary, ${SAMPLED.textSecondary})` }} />
          </Tooltip>
        )}
      </div>

      <div className='mt-2 flex items-baseline gap-1'>
        <span className='text-3xl font-semibold tabular-nums' style={{ color: `var(--ant-color-text, ${SAMPLED.textPrimary})` }}>
          {value}
        </span>
        {unit && (
          <span className='text-sm' style={{ color: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})` }}>
            {unit}
          </span>
        )}
      </div>

      {trend && (
        <div className='mt-2 flex items-center gap-1 text-xs' style={{ color: TREND_COLOR[trend.direction] }}>
          {TREND_ICON[trend.direction]}
          <span>{trend.text}</span>
        </div>
      )}
    </Card>
  );
}
