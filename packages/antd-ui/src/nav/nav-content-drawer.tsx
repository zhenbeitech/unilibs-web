/**
 * 内容区停靠抽屉（2026-10-13 自家族 console 客户筛选抽屉族上移）
 *
 * 贴导航 Shell 内容区左/右缘弹出的抽屉预设（「菜单右侧」交互）：锚点取五种
 * Shell 唯一的 Content（data-nav-scroll-mode 标记，navContentInnerStyle 保证
 * position:relative），rootStyle 以 absolute 停靠。chrome（浅遮罩/停靠侧投影/
 * 外凸关闭钮）由组件携带，头/体/脚内边距留给业务自定。
 *
 * 已知边界：停靠抽屉活在 Content 之内，scroll-mode='page' 的表格 CSS 修正
 * （NAV_SCROLL_MODE_CSS）会波及抽屉内的 antd Table——停靠抽屉内不放表格。
 */

import { Drawer } from 'antd';
import styles from './nav-content-drawer.module.css';
import type { DrawerProps } from 'antd';

/** 锚点解析：Shell 内容区（五 Shell 唯一 data-nav-scroll-mode）；Shell 外环境（测试/独立页）回落 body */
export function resolveNavContentContainer(): HTMLElement {
  return document.querySelector<HTMLElement>('[data-nav-scroll-mode]') ?? document.body;
}

export interface NavContentDrawerProps extends Omit<DrawerProps, 'placement' | 'getContainer' | 'rootStyle'> {
  /** 停靠侧：left=内容区左缘（菜单右侧，默认）；right=内容区右缘 */
  placement?: 'left' | 'right';
}

/** 内容区停靠抽屉：锚点容器/absolute 停靠/chrome 内置，业务只给 title/footer/children 等常规面 */
export function NavContentDrawer({ placement = 'left', zIndex = 12, rootClassName, ...restProps }: NavContentDrawerProps) {
  const dockClass = placement === 'right' ? styles.dockedRight : styles.dockedLeft;

  return (
    <Drawer
      {...restProps}
      placement={placement}
      zIndex={zIndex}
      getContainer={resolveNavContentContainer}
      rootStyle={{ position: 'absolute' }}
      rootClassName={[styles.root, dockClass, rootClassName].filter(Boolean).join(' ')}
    />
  );
}
