/**
 * 水平条形排名卡：名称 + 条 + 右对齐值（theme.md §五 T3-5）
 *
 * @description
 * 竞品对比三指标排名、引用排名、净口碑对比三处复用。主色极度克制（§一.3）：
 * 调用方给 highlight 的条吃主色，其余压浅灰；全部条都没标 highlight 时视为
 * 「不做强调」——一律主色（如单一指标的自家排名）。条宽按 items 内最大值
 * 归一化，圆头 pill 走 tailwind 类，圆角/内边距由 antd Card token 继承主题层。
 */

import { Card } from 'antd';

import { SAMPLED } from './palette';

export interface BarRankItem {
  /** 条目名（左侧定宽截断） */
  name: string;
  /** 条形与右侧值（条宽 = value / 行内最大值） */
  value: number;
  /** 强调条：true 吃主色；列表里至少一个 highlight 时其余条压浅灰 */
  highlight?: boolean;
}

export interface BarRankCardProps {
  /** 卡片标题（不传则无标题行） */
  title?: string;
  /** 值单位（右对齐值后缀，如 %、次） */
  unit?: string;
  /** 排名条目（按传入顺序自上而下） */
  items: BarRankItem[];
}

/** 水平条形排名卡。 */
export function BarRankCard({ title, unit, items }: BarRankCardProps) {
  const max = Math.max(0, ...items.map((item) => item.value));
  const hasHighlight = items.some((item) => item.highlight);

  return (
    <Card title={title}>
      <div className='flex flex-col gap-3'>
        {items.map((item) => {
          const emphasized = !hasHighlight || item.highlight === true;
          return (
            <div key={item.name} className='flex items-center gap-3'>
              <span className='w-28 shrink-0 truncate text-sm' style={{ color: `var(--ant-color-text, ${SAMPLED.textPrimary})` }}>
                {item.name}
              </span>
              <span className='h-2 flex-1 overflow-hidden rounded-full' style={{ backgroundColor: `var(--ant-color-fill-quaternary, ${SAMPLED.canvas})` }}>
                <span
                  className='block h-full rounded-full'
                  style={{
                    width: max > 0 ? `${(item.value / max) * 100}%` : '0%',
                    backgroundColor: emphasized ? `var(--ant-color-primary, ${SAMPLED.primary})` : `var(--ant-color-fill-tertiary, ${SAMPLED.border})`,
                  }}
                />
              </span>
              <span className='w-16 shrink-0 text-right text-sm tabular-nums' style={{ color: `var(--ant-color-text, ${SAMPLED.textPrimary})` }}>
                {item.value}
                {unit && (
                  <span className='ml-0.5' style={{ color: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})` }}>
                    {unit}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
