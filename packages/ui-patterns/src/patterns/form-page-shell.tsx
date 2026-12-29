/**
 * Form Page Shell
 *
 * @description
 * 表单页统一壳层，提供：
 * - 面包屑导航
 * - 返回列表按钮
 * - 表单标题和描述
 * - 统一的表单布局
 *
 * @features
 * - 面包屑导航
 * - 返回按钮
 * - 表单标题和描述
 * - 响应式布局
 * - 统一的表单容器
 *
 * @example
 * ```tsx
 * function CreateUserPage() {
 *   return (
 *     <FormPageShell
 *       title="创建用户"
 *       subTitle="填写用户信息"
 *       breadcrumbs={[
 *         { title: '首页', path: '/' },
 *         { title: '用户管理', path: '/users' },
 *         { title: '创建用户' },
 *       ]}
 *       onBack={() => navigate({ to: '/users' })}
 *     >
 *       <UserForm />
 *     </FormPageShell>
 *   );
 * }
 * ```
 */

import { Breadcrumb, Typography } from 'antd';
import { useNavigate } from '@tanstack/react-router';

import { BackHeader } from '@zhenbei/unilibs-ui-kit-antd';
import type { ReactNode } from 'react';

const { Title, Paragraph } = Typography;

/**
 * 面包屑项
 */
export interface BreadcrumbItem {
  /** 标题 */
  title: string;
  /** 路径（可选，最后一项通常不需要） */
  path?: string;
}

/**
 * FormPageShell Props
 */
export interface FormPageShellProps {
  /** 页面标题 */
  title: string;
  /** 页面副标题（描述） */
  subTitle?: string;
  /** 面包屑导航 */
  breadcrumbs?: Array<BreadcrumbItem>;
  /** 额外操作按钮（放在右上角） */
  extra?: ReactNode;
  /** 返回按钮回调（不提供则使用默认返回行为） */
  onBack?: () => void;
  /** 返回按钮文本 */
  backText?: string;
  /** 子内容（通常是表单） */
  children: ReactNode;
  /** 容器宽度 */
  width?: 'default' | 'narrow';
  /** 是否显示返回按钮 */
  showBackButton?: boolean;
}

/**
 * 表单页壳层
 *
 * @description
 * 提供统一的表单页布局和导航
 *
 * @features
 * - 面包屑导航
 * - 返回按钮
 * - 表单标题和描述
 * - 统一的表单容器
 * - 响应式布局
 */
export function FormPageShell({ title, subTitle, breadcrumbs, extra, onBack, backText = '返回', children, width = 'narrow', showBackButton = true }: FormPageShellProps) {
  const navigate = useNavigate();

  // 默认返回行为：返回上一页
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate({ to: '..', search: undefined });
    }
  };

  return (
    <div className='space-y-4'>
      {/* 顶部操作栏 */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-4'>
          {/* 返回按钮 */}
          {showBackButton && <BackHeader title={title} backText={backText} onBack={handleBack} />}

          {/* 面包屑导航 */}
          {breadcrumbs && breadcrumbs.length > 0 && (
            <Breadcrumb
              items={breadcrumbs.map((item, index) => ({
                key: index,
                title: item.path ? <a onClick={() => navigate({ to: item.path })}>{item.title}</a> : item.title,
              }))}
            />
          )}
        </div>

        {/* 额外操作按钮 */}
        {extra && <div>{extra}</div>}
      </div>

      {/* 表单容器 */}
      <div className={`rounded-lg border p-6 ${width === 'narrow' ? 'max-w-3xl mx-auto' : 'w-full'}`}>
        {/* 标题和描述 */}
        <div className={subTitle || !showBackButton ? 'mb-6' : ''}>
          {!showBackButton ? (
            <Title level={3} className='mb-2'>
              {title}
            </Title>
          ) : null}
          {subTitle && (
            <Paragraph type='secondary' className='mb-0'>
              {subTitle}
            </Paragraph>
          )}
        </div>

        {/* 表单内容 */}
        <div>{children}</div>
      </div>
    </div>
  );
}

/**
 * 默认导出
 */
export default FormPageShell;
