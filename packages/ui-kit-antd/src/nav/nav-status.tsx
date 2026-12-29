import { Empty, Spin, Typography, theme as antdTheme } from 'antd';
import { LoadingIcon } from '@zhenbei/unilibs-icons';

interface NavStatusFallbackProps {
  isLoading: boolean;
  isError: boolean;
  isAuthenticated: boolean;
  hasMenus: boolean;
}

/**
 * 导航兜底（NavShellProps.fallback，现状 SidebarStatus 三态收编）：
 * loading / error / 未登录·无菜单。品牌头由 shell 的 brand 槽渲染，
 * 这里只承载状态内容本体，避免双品牌。
 *
 * 上移自三仓 console 壳件（宿主超集形态为骨，2026-10-07）：零宿主差异，
 * 逐字搬迁零行为变化。
 */
export function NavStatusFallback({ isLoading, isError, isAuthenticated }: NavStatusFallbackProps) {
  const { token } = antdTheme.useToken();
  const textColor = token.colorTextSecondary;

  return (
    <div className='flex h-full items-center justify-center p-4' style={{ color: textColor }}>
      {isLoading ? (
        <Spin indicator={<LoadingIcon className='animate-spin' />} tip={<span>加载菜单中...</span>} />
      ) : isError ? (
        <Empty description={<Typography.Text style={{ color: 'inherit' }}>菜单加载失败</Typography.Text>} image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <Typography.Text style={{ color: 'inherit' }}>{!isAuthenticated ? '请先登录' : '暂无可用菜单'}</Typography.Text>
      )}
    </div>
  );
}

/** 三态兜底的判定（菜单数据未就绪时为真，shell 用 fallback 替换菜单渲染区） */
export function hasNavStatusFallback(state: { isLoading: boolean; isError: boolean; isAuthenticated: boolean; hasMenus: boolean }): boolean {
  return state.isLoading || state.isError || !state.isAuthenticated || !state.hasMenus;
}
