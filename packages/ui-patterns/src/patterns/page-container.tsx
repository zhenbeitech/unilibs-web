import { Flex, Grid, Menu, theme as antdTheme } from 'antd';
import { PageContainer as ProPageContainer } from '@ant-design/pro-components';
import { useMemo, useState } from 'react';
import type { MenuProps } from 'antd';
import type { PageContainerProps } from '@ant-design/pro-components';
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
      className={`${width === 'narrow' ? 'max-w-5xl' : ''} rounded-lg border md:p-6 lg:p-8`}
      style={{
        background: token.colorBgContainer,
        borderColor: token.colorBorderSecondary,
      }}
    >
      <Flex vertical gap={16}>{children}</Flex>
    </div>
  );
}

/**
 * 页面容器组件
 * 对 ProPageContainer 做轻封装，仅保留基础壳层职责。
 */
export interface AppPageContainerProps extends PageContainerProps {
  contentStyle?: CSSProperties;
}

export function PageContainer(props: AppPageContainerProps) {
  const { children, style, contentStyle, ...restProps } = props;

  return (
    <ProPageContainer
      ghost
      token={{
        paddingInlinePageContainerContent: 0,
        paddingBlockPageContainerContent: 8,
      }}
      style={{ height: '100%', ...style }}
      {...restProps}
    >
      <div className="h-full" style={{ height: '100%', ...contentStyle }}>
        {children}
      </div>
    </ProPageContainer>
  );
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
      className="h-full overflow-hidden rounded-lg border"
      style={{
        background: token.colorBgContainer,
        borderColor: token.colorBorderSecondary,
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

        <section className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <div className="mb-4 text-lg font-semibold" style={{ color: token.colorText }}>
            {title}
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
