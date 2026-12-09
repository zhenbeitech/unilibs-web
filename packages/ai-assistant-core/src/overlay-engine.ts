export interface OverlayMountOptions {
  mode: 'corner' | 'below' | 'above' | 'at';
  size?: { width: number; height: number };
  margin?: number;
}
export interface OverlayHandle { update: () => void; destroy: () => void; }
export interface OverlayEngine {
  mount: (el: HTMLElement, anchor: () => DOMRect | null, opts: OverlayMountOptions) => OverlayHandle;
  destroy: () => void;
}

export function createOverlayEngine(doc: Document = document): OverlayEngine {
  const container = doc.createElement('div');
  container.style.cssText = 'position:absolute;top:0;left:0;z-index:1000;';
  // 标记 AI 自有浮层：选中工具条等据此对 AI 弹窗内的选区退避（每个面各自建 engine，
  // 容器互不包含，跨面识别只能靠属性）
  container.setAttribute('data-ai-overlay', '');
  (doc.body ?? doc.documentElement).appendChild(container);
  const items = new Map<HTMLElement, { anchor: () => DOMRect | null; opts: OverlayMountOptions; update: () => void; destroy: () => void }>();

  function clamp(top: number, left: number, w: number, h: number): { top: number; left: number } {
    const vw = doc.defaultView!;
    const maxLeft = vw.scrollX + vw.innerWidth - w;
    const maxTop = vw.scrollY + vw.innerHeight - h;
    return { top: Math.max(vw.scrollY, Math.min(top, maxTop)), left: Math.max(vw.scrollX, Math.min(left, maxLeft)) };
  }

  function position(el: HTMLElement, rect: DOMRect, opts: OverlayMountOptions): void {
    const vw = doc.defaultView!;
    const size = opts.size ?? { width: el.offsetWidth || 22, height: el.offsetHeight || 22 };
    const m = opts.margin ?? 4;
    let top: number; let left: number;
    switch (opts.mode) {
      case 'corner': top = rect.bottom + vw.scrollY - size.height - m; left = rect.right + vw.scrollX - size.width - m; break;
      case 'above': top = rect.top + vw.scrollY - size.height - m; left = rect.left + vw.scrollX; break;
      case 'at': top = rect.bottom + vw.scrollY + m; left = rect.right + vw.scrollX; break;
      default: top = rect.bottom + vw.scrollY + m; left = rect.left + vw.scrollX;
    }
    const c = clamp(top, left, size.width, size.height);
    el.style.position = 'absolute';
    el.style.top = `${c.top}px`;
    el.style.left = `${c.left}px`;
  }

  function updateAll(): void {
    for (const [, item] of items) item.update();
  }
  doc.addEventListener('scroll', updateAll, true);
  doc.defaultView!.addEventListener('resize', updateAll);

  return {
    mount(el, anchor, opts) {
      const handle: OverlayHandle = {
        update() {
          const rect = anchor();
          if (!rect) { handle.destroy(); return; }
          position(el, rect, opts);
        },
        destroy() {
          items.delete(el);
          el.remove();
        },
      };
      items.set(el, { anchor, opts, update: handle.update, destroy: handle.destroy });
      container.appendChild(el);
      handle.update();
      return handle;
    },
    destroy() {
      doc.removeEventListener('scroll', updateAll, true);
      doc.defaultView!.removeEventListener('resize', updateAll);
      for (const [, item] of items) item.destroy();
      container.remove();
    },
  };
}
