import { memo } from 'react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../lib/utils';

// Markdown 元素渲染器：模块级定义——render 期创建组件会导致每次渲染整棵子树重挂载
const markdownComponents: Components = {
  a: ({ href, children }) => (
    <a href={href} target='_blank' rel='noopener noreferrer' className='underline underline-offset-2'>
      {children}
    </a>
  ),
  code: ({ className: codeClassName, children }) => <code className={cn('rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]', codeClassName)}>{children}</code>,
  pre: ({ children }) => <pre className='overflow-x-auto rounded-lg bg-muted p-3 text-[0.9em] leading-snug'>{children}</pre>,
  table: ({ children }) => (
    <div className='my-2 overflow-x-auto'>
      <table className='w-full border-collapse text-[0.9em] [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1'>
        {children}
      </table>
    </div>
  ),
};

/**
 * 共享 Markdown 渲染组件（Chat / Hive / Tripopc 复用）
 *
 * GFM（表格/任务列表/删除线）+ 链接新窗口 + 列表样式恢复。
 * 样式用 Tailwind 类直接映射到元素，不引入 typography 插件。
 */
export const MarkdownContent = memo(function MarkdownContent({ content, className }: { content: string; className?: string }) {
  return (
    <div
      className={cn(
        'text-sm leading-relaxed break-words sm:text-[15px] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
        // Tailwind preflight 会重置列表样式，这里恢复有序/无序列表可见性
        '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1',
        '[&_h1,&_h2,&_h3,&_h4]:mt-4 [&_h1,&_h2,&_h3,&_h4]:mb-2 [&_h1,&_h2,&_h3,&_h4]:font-semibold [&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
});
