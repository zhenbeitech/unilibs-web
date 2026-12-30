import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode, RefObject } from 'react';

/**
 * 手动锚定浮层（trigger + portal 到 body 的 fixed 小面板）。
 *
 * 为什么不用 antd Popover/Trigger：受控锚点在本应用部分容器内会飘到页面左上角，
 * 且 trigger click 与自定义触发器的 onClick 双击互相打架导致开即关；而 absolute
 * 面板会被 overflow: hidden 容器与 Modal 裁剪。故统一走 portal + fixed。
 *
 * 要点：
 * - antd 主题变量挂在应用内容器而非 :root，portal 到 body 后 var(--ant-*) 解析不到，
 *   打开时从锚点元素的计算样式把面板用到的变量抄成内联值带上（暗色主题天然正确）；
 * - 外点关闭用 pointerdown 捕获（不渲染全屏遮罩——遮罩会在「面板开着再点触发器」时
 *   先关后又被 click 重新打开，产生闪动竞态）；
 * - 打开期间跟随滚动/缩放重算锚点。
 *
 * 开关状态由调用方受控：trigger onClick 里 open ? onRequestClose() : setOpen(true)。
 */
const THEME_VAR_PREFIX = '--ant-';

export interface AnchorPopoverProps {
  open: boolean;
  /** 外点 / Escape 时回调，调用方负责收起 */
  onRequestClose: () => void;
  /** 定位锚点元素（通常是触发按钮） */
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  /** 面板宽度默认内容自适应，不随触发器（对齐业界下拉面板习惯）；传 true 则与锚点同宽起步 */
  minWidthFromAnchor?: boolean;
  /** 面板最大高度，默认尽量不出视口下缘（上限 320） */
  zIndex?: number;
  /** 覆写默认面板外观（背景/边框/内边距等） */
  style?: CSSProperties;
  className?: string;
}

export function AnchorPopover(props: AnchorPopoverProps) {
  const { open, onRequestClose, anchorRef } = props;
  const [anchor, setAnchor] = useState<{
    placement: 'bottom' | 'top';
    edge: number;
    left: number;
    minWidth: number;
    maxHeight: number;
    themeVars: Record<string, string>;
  } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const syncAnchor = useCallback(() => {
    const el = anchorRef.current;
    const rect = el?.getBoundingClientRect();
    if (!el || !rect) return;
    const cs = getComputedStyle(el);
    const themeVars: Record<string, string> = {};
    // 计算样式可枚举全部自定义属性：全量抄写 antd 变量，面板内任何 var() 都不用再维护清单
    for (let i = 0; i < cs.length; i++) {
      const name = cs.item(i);
      if (name.startsWith(THEME_VAR_PREFIX)) {
        const value = cs.getPropertyValue(name).trim();
        if (value) themeVars[name] = value;
      }
    }
    // 下方放不下（< 200px，约 5 行面板）且上方更宽裕时向上弹出
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const FLIP_THRESHOLD = 200;
    const cap = (space: number) => Math.max(200, Math.min(320, space));
    // 面板贴视口右缘时往回收（按常见面板最宽 ~460 预估）
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - 472));
    if (spaceBelow < FLIP_THRESHOLD && spaceAbove > spaceBelow) {
      setAnchor({ placement: 'top', edge: window.innerHeight - rect.top + 4, left, minWidth: rect.width, maxHeight: cap(spaceAbove), themeVars });
    } else {
      setAnchor({ placement: 'bottom', edge: rect.bottom + 4, left, minWidth: rect.width, maxHeight: cap(spaceBelow), themeVars });
    }
  }, [anchorRef]);

  const syncAnchorRef = useRef(syncAnchor);
  syncAnchorRef.current = syncAnchor;

  useEffect(() => {
    if (!open) return;
    syncAnchorRef.current();
    const onScroll = () => syncAnchorRef.current();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      onRequestClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onRequestClose();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onRequestClose, anchorRef]);

  if (!open || !anchor) return null;

  return createPortal(
    <div
      ref={panelRef}
      className={props.className}
      style={{
        position: 'fixed',
        [anchor.placement === 'top' ? 'bottom' : 'top']: anchor.edge,
        left: anchor.left,
        ...(props.minWidthFromAnchor === true ? { minWidth: anchor.minWidth } : {}),
        maxWidth: 'calc(100vw - 24px)',
        maxHeight: anchor.maxHeight,
        zIndex: props.zIndex ?? 1000,
        overflow: 'hidden',
        borderRadius: 8,
        background: 'var(--ant-color-bg-elevated, var(--ant-color-bg-container, #fff))',
        border: '1px solid var(--ant-color-border-secondary, #f0f0f0)',
        boxShadow: 'var(--ant-box-shadow-secondary, 0 6px 16px rgba(0, 0, 0, 0.12))',
        padding: 4,
        ...props.style,
        ...anchor.themeVars,
      }}
    >
      {props.children}
    </div>,
    document.body,
  );
}
