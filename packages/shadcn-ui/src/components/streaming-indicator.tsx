import { cn } from '../lib/utils';

/**
 * 共享流式渲染指示器（Chat / Hive / Tripopc 复用）
 *
 * 三种状态：
 * 1. 等待响应（无内容 + streaming）→ 脉冲点
 * 2. 流式输出中（有内容 + streaming）→ 闪烁光标
 * 3. 完成（非 streaming）→ 无指示器
 */
export function StreamingIndicator({ streaming, hasContent, className }: { streaming: boolean; hasContent: boolean; className?: string }) {
  if (!streaming) return null;

  // 有内容时显示闪烁光标
  if (hasContent) {
    return <span className={cn('ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-primary align-text-bottom', className)} aria-hidden />;
  }

  // 无内容时显示三个脉冲点
  return (
    <div className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}>
      <span className='size-1.5 animate-pulse rounded-full bg-primary' />
      <span className='size-1.5 animate-pulse rounded-full bg-primary [animation-delay:150ms]' />
      <span className='size-1.5 animate-pulse rounded-full bg-primary [animation-delay:300ms]' />
    </div>
  );
}
