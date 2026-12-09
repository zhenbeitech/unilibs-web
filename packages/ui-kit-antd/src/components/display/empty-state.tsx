/**
 * 空态组件：居中插画槽 + 一句人话 + 行动按钮（theme.md §一.10 / §五 T3-8）
 *
 * @description
 * 发稿记录/运营报告等页面的空态范本件。不传 illustration 时渲染默认插画
 * （软底圆 + 收件箱图标，引用 antd 填充/文字变量跟随主题）；传了则整个
 * 插画槽交给调用方（自绘 SVG/图片/lottie 均可）。
 */

import type { ReactNode } from 'react';

import { InboxOutlined } from '@ant-design/icons';

import { SAMPLED } from './palette';

export interface EmptyStateProps {
  /** 一句话主文案（如「还没有发稿记录」） */
  title: string;
  /** 补充说明（流程指引等，可选） */
  description?: string;
  /** 行动区：通常放一个 antd Button（可选） */
  action?: ReactNode;
  /** 插画槽：不传时用默认插画（软底圆 + 收件箱图标） */
  illustration?: ReactNode;
}

/** 空态：居中排版，插画/文案/行动三段纵排。 */
export function EmptyState({ title, description, action, illustration }: EmptyStateProps) {
  return (
    <div className='flex flex-col items-center justify-center px-6 py-12 text-center'>
      {illustration ?? (
        <div className='mb-4 flex size-16 items-center justify-center rounded-full' style={{ backgroundColor: `var(--ant-color-fill-quaternary, ${SAMPLED.canvas})` }}>
          <InboxOutlined style={{ fontSize: 24, color: `var(--ant-color-text-quaternary, ${SAMPLED.textSecondary})` }} />
        </div>
      )}

      <div className='text-[15px] font-medium' style={{ color: `var(--ant-color-text, ${SAMPLED.textPrimary})` }}>
        {title}
      </div>

      {description && (
        <div className='mt-1 max-w-sm text-sm' style={{ color: `var(--ant-color-text-secondary, ${SAMPLED.textSecondary})` }}>
          {description}
        </div>
      )}

      {action && <div className='mt-4'>{action}</div>}
    </div>
  );
}
