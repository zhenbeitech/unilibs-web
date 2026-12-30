/**
 * 内容区滚动模式（2026-10-08 scroll-mode 加法式）
 *
 * shell 按 NavShellProps.scrollMode 写入（page=整页滚动 / viewport=视口固定、
 * 内容区局部滚动），壳内填充件（antd-patterns 的 useViewportFillStyle 及其上的
 * FillCard/TablePage）经 useNavScrollMode 消费：page 模式下跳过视口实测、卡片
 * 回落自然高度，分页器随流落在页面末尾。缺省 'viewport' 与存量行为对齐
 * （未传 prop 的宿主零变化）。
 *
 * Context 正本放 kit：壳是提供方、patterns 是消费方（依赖方向 patterns → kit，
 * 禁止反向）。消费方经包根导出取用，勿深引本文件。
 */

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { LayoutScrollMode } from '@zhenbei/unilibs-web-utils';

export const NavScrollModeContext = createContext<LayoutScrollMode>('viewport');

/**
 * page 模式配套 CSS（2026-10-12）：rc-table 在 scroll.y 有数据时无条件给
 * `.ant-table-body` 写内联 `overflow-y: scroll`（@rc-component/table Table.js
 * scrollYStyle），经典滚动条环境下即使零溢出也常驻一条表体内滚动条——而整页
 * 滚动模式表体自然生长、不该有任何内部滚动。壳层 Content 以
 * data-nav-scroll-mode 标记当前模式，此处把 page 模式下的表体强制纵向滚动
 * 收敛掉；viewport 模式零匹配、行为不变。抽屉/弹层 portal 在 Content 之外，
 * 不受影响。!important 用于压过 rc-table 的内联样式（fill-card CSS 同款手法）。
 * 分页器随流落在卡底时，上方留白对齐卡体 padding-bottom（24）：表下空白带内
 * 上下对称、垂直居中（viewport 模式分页器钉底，不在此规则内）。
 */
export const NAV_SCROLL_MODE_CSS = `
/* 只收窄正文，滚动条、挂载到 Content 的抽屉和导航始终占用原有空间。 */
.unilibs-nav-content-inner {
  display: contents;
}

html[data-content-width='fixed'] .unilibs-nav-content-inner {
  display: block;
  max-width: 1440px;
  height: 100%;
  margin-inline: auto;
}

[data-nav-scroll-mode='page'] .ant-table-body,
[data-nav-scroll-mode='page'] .ant-table-content {
  max-height: none !important;
  overflow-y: hidden !important;
}

[data-nav-scroll-mode='page'] .ant-table-pagination.ant-pagination {
  margin-top: 24px !important;
}
`;

export interface NavScrollModeProviderProps {
  value: LayoutScrollMode;
  children: ReactNode;
}

/** shell 内容区写入滚动模式（NavShellProps.scrollMode 的落地点） */
export function NavScrollModeProvider({ value, children }: NavScrollModeProviderProps) {
  return (
    <>
      <style href='unilibs-nav-scroll-mode' precedence='medium'>{NAV_SCROLL_MODE_CSS}</style>
      <NavScrollModeContext.Provider value={value}>
        <div className='unilibs-nav-content-inner'>{children}</div>
      </NavScrollModeContext.Provider>
    </>
  );
}

/** 读取最近 shell 写入的滚动模式；壳外消费（弹层/独立页）回落 'viewport'（现状行为） */
export function useNavScrollMode(): LayoutScrollMode {
  return useContext(NavScrollModeContext);
}
