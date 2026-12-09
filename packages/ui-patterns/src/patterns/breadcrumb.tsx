/**
 * 面包屑双形态工厂 —— 顶栏平铺 + 内容区折叠芯片
 *
 * @description
 * createBreadcrumb 工厂：宿主注入标题解析与屏幕模式，返回
 * { buildBreadcrumbItems, BreadcrumbNav, ContentBreadcrumb }。与 console 三仓
 * 同名面包屑同源（2026-10-07 上移，宿主超集形态为骨）：
 * - buildBreadcrumbItems(pathname)：纯函数轨迹构造——顶层恒为「首页」链接、
 *   末段为纯文本当前位置、中间段可点击回退；UUID 资源段默认跳过（宿主
 *   演进：避免一长串不可读字符，其动作段由词表译成中文）
 * - BreadcrumbNav：顶栏形态（classic/rail/workspace 消费），居左平铺完整轨迹
 * - ContentBreadcrumb：内容区折叠形态（mixed/top 消费），折叠成「当前页名 +
 *   小箭头」芯片、悬停浮层展开完整层级；mobile 一律不渲染
 * 标题解析端口化：resolveTitle(currentPath, segment) 由宿主提供
 * （部分宿主=静态菜单配置+模块词表；另一些宿主=路由专名表+段词表），
 * 未命中时 kit 回落显示原始段文本。
 *
 * @example
 * ```tsx
 * const { BreadcrumbNav, ContentBreadcrumb } = createBreadcrumb({
 *   useScreenMode: () => useLayoutStore(),
 *   resolveTitle: (path, segment) => pathTitleMap.get(path) ?? SEGMENT_LABELS[segment],
 * });
 * ```
 */

import { Breadcrumb, Button, Popover, theme as antdTheme } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import { Link, useLocation as useTanstackLocation } from '@tanstack/react-router';
import { useMemo } from 'react';
import type { BreadcrumbProps } from 'antd';

/** UUID 段（页面/模板等资源 id）不进面包屑，避免一长串不可读字符 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 工厂选项 */
export interface CreateBreadcrumbOptions {
  /**
   * 宿主屏幕模式 hook：返回 { screenMode }（'mobile' 时两种形态均不渲染）
   */
  useScreenMode: () => { screenMode: string };

  /**
   * 段标题解析端口：currentPath 为累积路径（如 /enterprise/customer）、
   * segment 为当前段。返回 undefined 时回落显示原始段文本。
   */
  resolveTitle?: (currentPath: string, segment: string) => string | undefined;

  /**
   * 首页段文案，默认「首页」
   */
  homeLabel?: string;

  /**
   * 折叠芯片在末段非纯文本时的兜底文案，默认「当前位置」
   */
  currentFallbackLabel?: string;

  /**
   * 跳过 UUID 资源段（形态演进，默认开启；关闭则原样展示资源 id）
   */
  skipUuidSegments?: boolean;

  /**
   * 当前位置 hook（缺省 @tanstack/react-router useLocation；测试或非 TanStack
   * 宿主可注入 () => ({ pathname })）
   */
  useLocation?: () => { pathname: string };
}

/**
 * 创建面包屑双形态组件族（宿主注入标题解析与屏幕模式）
 */
export function createBreadcrumb({
  useScreenMode,
  resolveTitle,
  homeLabel = '首页',
  currentFallbackLabel = '当前位置',
  skipUuidSegments = true,
  useLocation = useTanstackLocation,
}: CreateBreadcrumbOptions) {
  /**
   * 面包屑轨迹（纯函数）：标题经 resolveTitle 解析，未命中回落原始段文本；
   * 顶层 items[0] 恒为「首页」链接，末段为纯文本当前位置。
   */
  function buildBreadcrumbItems(pathname: string): NonNullable<BreadcrumbProps['items']> {
    const pathSegments = pathname.split('/').filter(Boolean);
    const items: NonNullable<BreadcrumbProps['items']> = [{ title: <Link to='/'>{homeLabel}</Link> }];

    let currentPath = '';
    for (const segment of pathSegments) {
      currentPath += `/${segment}`;
      if (skipUuidSegments && UUID_PATTERN.test(segment)) {
        // 资源 id 不展示；其动作段（edit 等）由宿主词表译成中文
        continue;
      }
      const title = resolveTitle?.(currentPath, segment) ?? segment;
      const isLast = segment === pathSegments[pathSegments.length - 1];
      items.push({
        title: isLast ? title : <Link to={currentPath}>{title}</Link>,
      });
    }

    return items;
  }

  /**
   * 面包屑导航（顶栏形态，classic/rail/workspace 消费）：居左平铺完整轨迹。
   */
  function BreadcrumbNav() {
    const location = useLocation();
    const { screenMode } = useScreenMode();

    // 移动端不显示面包屑，节省空间
    if (screenMode === 'mobile') {
      return null;
    }

    return <Breadcrumb items={buildBreadcrumbItems(location.pathname)} />;
  }

  /**
   * 内容区折叠面包屑（mixed/top 消费）：默认折叠成「当前页名 + 小箭头」芯片，
   * 悬停展开浮层呈现完整层级轨迹，祖先段可点击回退。mobile 不渲染。
   */
  function ContentBreadcrumb() {
    const location = useLocation();
    const { screenMode } = useScreenMode();
    const { token } = antdTheme.useToken();

    const items = useMemo(() => buildBreadcrumbItems(location.pathname), [location.pathname]);

    if (screenMode === 'mobile') {
      return null;
    }

    const lastTitle = items[items.length - 1]?.title;
    const currentLabel = typeof lastTitle === 'string' ? lastTitle : currentFallbackLabel;

    return (
      <Popover trigger='hover' placement='bottomRight' content={<Breadcrumb items={items} />}>
        <Button type='text' size='small' icon={<DownOutlined />} iconPlacement='end' style={{ color: token.colorTextDescription, fontWeight: 500 }}>
          {currentLabel}
        </Button>
      </Popover>
    );
  }

  return { buildBreadcrumbItems, BreadcrumbNav, ContentBreadcrumb };
}
