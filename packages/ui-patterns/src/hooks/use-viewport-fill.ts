import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useNavScrollMode } from '@zhenbei/unilibs-ui-kit-antd';

/** 面板最小内容高度：仅极小视口兜底（避免卡片被压没）。 */
export const VIEWPORT_FILL_MIN_HEIGHT = 200;

/**
 * 撑满视口剩余高度：在应用的滚动容器（.ant-layout-content）内实测——把面板临时
 * 撑到 9999px 一次读出「面板以下全部固定结构」（卡片内边距/边框、容器 padding）
 * 的真实占位，再精确算出高度 = 滚动容器可视高 − 面板顶位 − 下方占位；面板正好
 * 填满可见区、不产生页面级滚动。视口极小或无 .ant-layout-content 祖先（非 Layout
 * 环境，如测试/storybook）时兜底为 minHeight。
 *
 * 房屋骨架（PageHeader → 筛选卡 → 填充内容卡）的内容卡依赖此高度做 Table
 * `scroll={{ y: '100%' }}` 内部滚动；console 侧同名 hook 的同构实现，保持
 * ui-patterns 自包含、不反向依赖应用层。
 *
 * 滚动模式适配（2026-10-08）：壳层为 page（整页滚动）时不实测、返回空样式——
 * 卡片回落自然高度随文档滚动，分页器随流落在页面末尾；模式经 kit
 * NavScrollModeProvider 写入，切换时本 effect 随依赖重跑（回到 viewport 即重测）。
 */
export function useViewportFillStyle() {
  const scrollMode = useNavScrollMode();
  const ref = useRef<HTMLDivElement | null>(null);
  const [fillStyle, setFillStyle] = useState<CSSProperties>({ minHeight: VIEWPORT_FILL_MIN_HEIGHT });

  useEffect(() => {
    if (scrollMode === 'page') {
      setFillStyle((prev) => (prev.height === undefined && prev.minHeight === undefined ? prev : {}));
      return;
    }

    const el = ref.current;
    if (!el) return;
    const scroller = el.closest('.ant-layout-content');
    if (!(scroller instanceof HTMLElement)) return;

    const update = () => {
      if (el.getBoundingClientRect().width === 0) return; // 面板隐藏中，量测无意义
      const prevHeight = el.style.height;
      // 临时撑高一次，读出「面板顶位 + 面板以下固定占位」——scrollHeight 与面板高度解耦
      el.style.height = '9999px';
      const topIn = el.getBoundingClientRect().top + scroller.scrollTop - scroller.getBoundingClientRect().top;
      const below = scroller.scrollHeight - topIn - 9999;
      el.style.height = prevHeight;
      const fill = Math.max(VIEWPORT_FILL_MIN_HEIGHT, Math.round(scroller.clientHeight - topIn - below));
      setFillStyle((prev) => (prev.height === `${fill}px` ? prev : { minHeight: VIEWPORT_FILL_MIN_HEIGHT, height: `${fill}px` }));
    };

    // 首帧字体/数据状态可能未定，布局稳定后复核；此后随窗口与容器尺寸变化重测。
    // 滚动容器（.ant-layout-content）在视口固定模式下尺寸恒定、永不触发 RO——卡上方
    // 结构（PageHeader/筛选卡/数据加载完成）引起的回流必须另观察父容器才能重测，
    // 否则首帧脏值固化（2026-10-08 员工目录 72px 溢出根因之二）。
    update();
    const raf = requestAnimationFrame(() => update());
    const timer = window.setTimeout(update, 300);
    window.addEventListener('resize', update);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => update());
      observer.observe(scroller);
      if (el.parentElement) {
        observer.observe(el.parentElement);
      }
    }
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [scrollMode]);

  return { ref, fillStyle };
}
