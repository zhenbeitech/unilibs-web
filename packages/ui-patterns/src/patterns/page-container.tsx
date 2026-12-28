import { Flex, Grid, Menu, Spin, Tabs, theme as antdTheme } from 'antd';
import { PageHeader } from '@unilibs/ui-kit-antd';
import { useMemo, useState } from 'react';
import type { MenuProps, TabsProps } from 'antd';
import type { CSSProperties, ReactNode } from 'react';

export interface DetailPageShellProps {
  menuItems: NonNullable<MenuProps['items']>;
  selectedKey: string;
  title: ReactNode;
  onSelect: (key: string) => void;
  children: ReactNode;
}

export interface ContentSurfaceProps {
  children: ReactNode;
  width?: 'default' | 'narrow';
  padding?: 'default' | 'none';
}

export function useDetailPageNavigation<const TMap extends Record<string, string>>(
  titleMap: TMap,
  initialKey: keyof TMap & string,
) {
  type TKey = keyof TMap & string;

  const [selectedKey, setSelectedKey] = useState<TKey>(initialKey);

  const menuItems = useMemo<NonNullable<MenuProps['items']>>(
    () =>
      (Object.entries(titleMap) as Array<[TKey, string]>).map(([key, label]) => ({
        key,
        label,
      })),
    [titleMap],
  );

  return {
    selectedKey,
    setSelectedKey,
    menuItems,
    title: titleMap[selectedKey],
  };
}

/**
 * 单栏内容壳层
 * 统一普通页 / 设置页内容区的表面层与宽度语义。
 */
export function ContentSurface({ children, width = 'default', padding = 'default' }: ContentSurfaceProps) {
  const { token } = antdTheme.useToken();
  const isBare = padding === 'none';

  // 内容统一 16px 纵向间距（2026-10-07 家族裁决：宿主形态入 kit 正本，
  // 三仓 ContentSurface 多子内容间距统一，页面免自管 margin）
  if (isBare) {
    return <Flex vertical gap={16} className={width === 'narrow' ? 'max-w-5xl' : ''}>{children}</Flex>;
  }

  return (
    <div
      className={`${width === 'narrow' ? 'max-w-5xl' : ''} border p-4 md:p-6 lg:p-8`}
      style={{
        background: token.colorBgContainer,
        borderColor: token.colorBorderSecondary,
        borderRadius: token.borderRadiusLG,
      }}
    >
      <Flex vertical gap={16}>{children}</Flex>
    </div>
  );
}

/**
 * 页面容器组件（2026-12-28 升级为 AntD 原生实现）
 *
 * 彻底移除内部 ProPageContainer 依赖：解决暗→亮切换时主标题颜色残留白字的缺陷，
 * 并使 PageContainer 与 TablePage 共享同一套 PageHeader 排版与 token 响应。
 */
export interface AppPageContainerProps {
  title?: ReactNode;
  subTitle?: ReactNode;
  extra?: ReactNode;
  content?: ReactNode;
  footer?: Array<ReactNode> | ReactNode;
  header?: {
    title?: ReactNode;
    subTitle?: ReactNode;
    extra?: ReactNode;
  };
  tabList?: Array<{ key: string; tab: ReactNode; disabled?: boolean }>;
  tabActiveKey?: string;
  onTabChange?: (activeKey: string) => void;
  onBack?: () => void;
  loading?: boolean;
  ghost?: boolean;
  style?: CSSProperties;
  contentStyle?: CSSProperties;
  className?: string;
  children?: ReactNode;
}

export function PageContainer({
  title,
  subTitle,
  extra,
  content,
  footer,
  header,
  tabList,
  tabActiveKey,
  onTabChange,
  onBack,
  loading = false,
  style,
  contentStyle,
  className,
  children,
}: AppPageContainerProps) {
  const resolvedTitle = title ?? header?.title;
  const resolvedSubTitle = subTitle ?? header?.subTitle;
  const resolvedExtra = extra ?? header?.extra;

  const tabItems: TabsProps['items'] = tabList?.map((item) => ({
    key: item.key,
    label: item.tab,
    disabled: item.disabled,
  }));

  const body = (
    <div className={`flex h-full flex-col ${className ?? ''}`.trim()} style={style}>
      {resolvedTitle || resolvedExtra || content ? (
        <PageHeader
          title={typeof resolvedTitle === 'string' ? resolvedTitle : ''}
          subtitle={typeof resolvedSubTitle === 'string' ? resolvedSubTitle : undefined}
          extra={resolvedExtra}
          onBack={onBack}
          content={
            <>
              {resolvedTitle && typeof resolvedTitle !== 'string' ? <div className='mb-1 text-lg font-semibold'>{resolvedTitle}</div> : null}
              {resolvedSubTitle && typeof resolvedSubTitle !== 'string' ? <div className='mb-1'>{resolvedSubTitle}</div> : null}
              {content}
            </>
          }
          footer={
            tabItems && tabItems.length > 0 ? (
              <Tabs activeKey={tabActiveKey} items={tabItems} onChange={onTabChange} className='-mb-3' />
            ) : undefined
          }
        />
      ) : null}
      <div className='min-h-0 flex-1' style={contentStyle}>
        {children}
      </div>
      {footer ? <div className='mt-4 flex items-center justify-end gap-2'>{footer}</div> : null}
    </div>
  );

  if (loading) {
    return <Spin spinning>{body}</Spin>;
  }

  return body;
}

/**
 * 详情页双栏壳层
 * 统一左侧导航 / 右侧内容模式，避免页面重复拼装边框和背景。
 */
export function DetailPageShell({ menuItems, selectedKey, title, onSelect, children }: DetailPageShellProps) {
  const screens = Grid.useBreakpoint();
  const { token } = antdTheme.useToken();
  const menuMode: MenuProps['mode'] = screens.md ? 'inline' : 'horizontal';

  return (
    <div
      className="h-full overflow-hidden border"
      style={{
        background: token.colorBgContainer,
        borderColor: token.colorBorderSecondary,
        borderRadius: token.borderRadiusLG,
      }}
    >
      <div className={`flex h-full min-h-[420px] flex-col ${screens.md ? 'md:flex-row' : ''}`}>
        <aside
          className={`shrink-0 ${screens.md ? 'w-60 border-r' : 'border-b'}`}
          style={{ borderColor: token.colorBorderSecondary }}
        >
          <Menu
            mode={menuMode}
            selectedKeys={[selectedKey]}
            items={menuItems}
            onClick={({ key }) => onSelect(String(key))}
            className="border-0 bg-transparent"
            style={{ background: 'transparent' }}
          />
        </aside>

        <section className="min-w-0 flex-1 p-4 md:p-6">
          <div className="mb-4 text-base font-semibold" style={{ color: token.colorTextHeading }}>
            {title}
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
