import { Breadcrumb, Space, Typography } from 'antd';
import { BackHeader } from './back-header';
import type { BreadcrumbProps } from 'antd';
import type { ReactNode } from 'react';

/**
 * 页面头部组件
 * 仅保留标题、面包屑和扩展区能力；完整页面壳层优先使用 PageContainer。
 */
export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumb?: BreadcrumbProps['items'];
  extra?: ReactNode;
  footer?: ReactNode;
  content?: ReactNode;
  onBack?: () => void;
}

export function PageHeader({ title, subtitle, breadcrumb, extra, footer, content, onBack }: PageHeaderProps) {
  if (onBack) {
    return (
      <div className="mb-4">
        {breadcrumb && <Breadcrumb items={breadcrumb} className="mb-2" />}
        <BackHeader title={title} onBack={onBack} extra={extra} />
        {subtitle ? <Typography.Text type="secondary">{subtitle}</Typography.Text> : null}
        {content ? <div>{content}</div> : null}
        {footer ? <div>{footer}</div> : null}
      </div>
    );
  }
  return (
    <div className="mb-4">
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          {breadcrumb && <Breadcrumb items={breadcrumb} className="mb-2" />}
          <Space orientation="vertical" size={4} className="w-full">
            <Space size={12} align="baseline" wrap>
              <Typography.Title level={4} className="!mb-0">
                {title}
              </Typography.Title>
              {subtitle ? <Typography.Text type="secondary">{subtitle}</Typography.Text> : null}
            </Space>
            {content ? <div>{content}</div> : null}
          </Space>
        </div>
        {extra ? <div>{extra}</div> : null}
      </div>
      {footer ? <div>{footer}</div> : null}
    </div>
  );
}

/**
 * 完整页面布局组件
 * 仅兼容存量页面，后续新增页面优先使用 PageContainer。
 */
export interface PageLayoutProps {
  title: string;
  subtitle?: string;
  breadcrumb?: BreadcrumbProps['items'];
  extra?: ReactNode;
  footer?: ReactNode;
  headerContent?: ReactNode;
  children: ReactNode;
}

export function PageLayout({ title, subtitle, breadcrumb, extra, footer, headerContent, children }: PageLayoutProps) {
  return (
    <div className="h-full">
      <PageHeader title={title} subtitle={subtitle} breadcrumb={breadcrumb} extra={extra} footer={footer} content={headerContent} />
      <div className="min-h-[calc(100vh-200px)] p-6">{children}</div>
    </div>
  );
}
