/**
 * 堆叠比例条：单条 100% 堆叠 + 小字图例（theme.md §五 T3-6）
 *
 * @description
 * 正/中/负口碑、提及率分布、引用分类三处复用；也可塞进表格单元格（height
 * 调小、图例由外层接管——传无 label 的 segments 即不出图例）。颜色由调用方
 * 传入（图表语义色，建议 `var(--chart-1..5)`），圆头 pill 走 tailwind 类，
 * 不写死像素圆角。
 */

import { SAMPLED } from './palette';

export interface StackBarSegment {
  /** 段值（按占总量比例分宽；非正数段不渲染） */
  value: number;
  /** 段色：任意可用 CSS 值（hex 或 var(--chart-*)） */
  color: string;
  /** 图例文案：不传则该段不进图例 */
  label?: string;
}

export interface StackBarProps {
  /** 堆叠段（按传入顺序从左到右排布） */
  segments: StackBarSegment[];
  /** 条高（px），默认 8；表格单元格内建议 6 */
  height?: number;
}

/** 单条堆叠比例条：带 label 的段自动生成下方小字图例。 */
export function StackBar({ segments, height = 8 }: StackBarProps) {
  const total = segments.reduce((sum, segment) => sum + (segment.value > 0 ? segment.value : 0), 0);
  const legendSegments = segments.filter((segment) => segment.label);

  return (
    <div>
      <div
        role='img'
        aria-label={segments.map((segment) => (segment.label ? `${segment.label} ${segment.value}` : `${segment.value}`)).join('，')}
        className='flex w-full overflow-hidden rounded-full'
        style={{ height, backgroundColor: `var(--ant-color-fill-quaternary, ${SAMPLED.canvas})` }}
      >
        {total > 0 &&
          segments.map((segment, index) =>
            segment.value > 0 ? <span key={index} style={{ width: `${(segment.value / total) * 100}%`, backgroundColor: segment.color }} /> : null,
          )}
      </div>

      {legendSegments.length > 0 && (
        <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs' style={{ color: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})` }}>
          {legendSegments.map((segment, index) => (
            <span key={index} className='inline-flex items-center gap-1.5'>
              <span className='size-2 rounded-full' style={{ backgroundColor: segment.color }} />
              {segment.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
