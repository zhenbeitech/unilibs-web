export interface FieldTarget { element: HTMLElement; aiField?: string; aiContext?: string; }
export interface FieldScannerOptions {
  onTargetAdded: (target: FieldTarget) => void;
  onTargetRemoved: (el: HTMLElement) => void;
  excluded?: (el: HTMLElement) => boolean;
  root?: ParentNode;
}

function toTarget(el: Element): FieldTarget {
  return {
    element: el as HTMLElement,
    aiField: el.getAttribute('data-ai-field') ?? undefined,
    aiContext: el.getAttribute('data-ai-context') ?? undefined,
  };
}

export function startFieldScanner(opts: FieldScannerOptions): { stop: () => void } {
  const root = opts.root ?? document;
  const seen = new Set<HTMLElement>();
  const scan = () => {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('textarea, [contenteditable="true"]'))) {
      if (seen.has(el) || opts.excluded?.(el)) continue;
      seen.add(el);
      opts.onTargetAdded(toTarget(el));
    }
  };
  scan();
  const mo = new MutationObserver((muts) => {
    if (muts.some((m) => Array.from(m.addedNodes).some((n) => n.nodeType === 1))) scan();
    for (const m of muts) {
      for (const node of Array.from(m.removedNodes)) {
        if (node.nodeType === 1) {
          const el = node as HTMLElement;
          if (seen.has(el)) { seen.delete(el); opts.onTargetRemoved(el); }
          else for (const desc of Array.from(el.querySelectorAll<HTMLElement>('textarea, [contenteditable="true"]'))) {
            if (seen.has(desc)) { seen.delete(desc); opts.onTargetRemoved(desc); }
          }
        }
      }
    }
  });
  mo.observe(root, { childList: true, subtree: true });
  return { stop: () => { mo.disconnect(); seen.clear(); } };
}

export function startSelectionWatcher(opts: {
  onSelection: (sel: { text: string; rect: DOMRect | null } | null) => void;
  debounceMs?: number;
}): { stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const handler = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const sel = document.getSelection();
      const text = sel?.toString().trim() ?? '';
      if (!sel || !text || sel.rangeCount === 0) { opts.onSelection(null); return; }
      opts.onSelection({ text, rect: sel.getRangeAt(0).getBoundingClientRect() });
    }, opts.debounceMs ?? 200);
  };
  document.addEventListener('selectionchange', handler);
  return { stop: () => { document.removeEventListener('selectionchange', handler); clearTimeout(timer); } };
}

const NOISE = 'script,style,nav,footer,header,aside,[role=navigation],[role=banner],[role=complementary]';

/** 页面降噪提取（spec §4.3 未注册路由的降级上下文）。 */
export function extractPageContext(doc: Document): { title: string; text: string } {
  try {
    const clone = doc.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(NOISE).forEach((el) => el.remove());
    // jsdom 未实现 innerText：退回 textContent（浏览器内仍优先渲染文本 innerText）
    let text = (clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').replace(/\n\s*\n/g, '\n').trim();
    // 截断预算：4000 字内容 + 1 字符省略号（U+2026）= 4001，与测试断言 `≤ 4001 // 4000 + '...'` 对齐
    if (text.length > 4000) text = `${text.slice(0, 4000)}…`;
    return { title: doc.title ?? '', text };
  } catch {
    return { title: doc.title ?? '', text: '' };
  }
}
