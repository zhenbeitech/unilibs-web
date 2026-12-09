export interface AdapterTextResult { text: string; isSelection: boolean; fullText: boolean; }
export interface EditorAdapter {
  id: 'standard' | 'richText' | 'staticText';
  isApplicable: (el: Element | null) => boolean;
  getText: (el: Element) => AdapterTextResult;
  getRect: (el: Element) => DOMRect | null;
  applyReplace?: (el: Element, fullText: boolean, newText: string) => boolean;
}

/** React 受控组件回写铁律：经原型 native setter 写值再派发 input（spec §4.1）。 */
export function setNativeValue(el: HTMLTextAreaElement | HTMLInputElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')!.set!;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function dispatchInput(host: Element): void {
  host.dispatchEvent(new Event('input', { bubbles: true }));
}

function isContentEditable(el: Element | null): boolean {
  if (!el) return false;
  const he = el as HTMLElement;
  if (he.isContentEditable) return true; // 真实浏览器：权威计算值
  // jsdom 未实现 contentEditable IDL 反射：退回检查 attribute 与属性值
  const attr = el.getAttribute('contenteditable');
  if (attr === '' || attr?.toLowerCase() === 'true' || attr?.toLowerCase() === 'plaintext-only') return true;
  return he.contentEditable === 'true' || he.contentEditable === 'plaintext-only';
}

/** 穿越 shadow DOM 向上找 contenteditable 宿主。 */
export function getEditableHost(el: Element | null): HTMLElement | null {
  let node: Node | null = el;
  while (node) {
    if (node.nodeType === 1 && isContentEditable(node as Element)) return node as HTMLElement;
    const root = node.getRootNode() as ShadowRoot | Document;
    node = 'host' in root ? root.host : node.parentElement;
  }
  return null;
}

const standard: EditorAdapter = {
  id: 'standard',
  isApplicable: (el) => !!el && el.tagName === 'TEXTAREA',
  getText(el) {
    const ta = el as HTMLTextAreaElement;
    const selected = ta.value.substring(ta.selectionStart ?? 0, ta.selectionEnd ?? 0);
    if (!selected && ta.value.trim()) return { text: ta.value.trim(), isSelection: false, fullText: true };
    return { text: selected, isSelection: !!selected, fullText: false };
  },
  getRect: (el) => el.getBoundingClientRect(),
  applyReplace(el, fullText, newText) {
    const ta = el as HTMLTextAreaElement;
    if (fullText) { setNativeValue(ta, newText); return true; }
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    setNativeValue(ta, ta.value.substring(0, start) + newText + ta.value.substring(end));
    ta.selectionStart = ta.selectionEnd = start + newText.length;
    return true;
  },
};

const richText: EditorAdapter = {
  id: 'richText',
  isApplicable: (el) => !!getEditableHost(el),
  getText(el) {
    const host = getEditableHost(el)!;
    const sel = host.ownerDocument.getSelection();
    const selected = sel?.toString() ?? '';
    if (selected) return { text: selected, isSelection: true, fullText: false };
    return { text: (host.innerText || host.textContent || '').trim(), isSelection: false, fullText: true };
  },
  getRect(el) {
    const host = getEditableHost(el)!;
    const sel = host.ownerDocument.getSelection();
    const rect = sel?.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
    return rect && (rect.width || rect.height) ? rect : host.getBoundingClientRect();
  },
  applyReplace(el, fullText, newText) {
    const host = getEditableHost(el);
    if (!host) return false;
    host.focus();
    const doc = host.ownerDocument;
    const sel = doc.getSelection();
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
    if (fullText || !range) {
      host.textContent = newText;
      dispatchInput(host);
      return true;
    }
    doc.execCommand?.('insertText', false, newText);
    if ((host.innerText || '').includes(newText)) return true; // execCommand 生效
    range.deleteContents();
    const node = doc.createTextNode(newText);
    range.insertNode(node);
    const caret = doc.createRange();
    caret.setStartAfter(node); caret.collapse(true);
    sel?.removeAllRanges(); sel?.addRange(caret);
    dispatchInput(host);
    return true;
  },
};

const staticText: EditorAdapter = {
  id: 'staticText',
  isApplicable: () => true,
  getText(el) {
    const sel = el.ownerDocument.getSelection();
    const text = sel?.toString().trim() ?? '';
    return { text, isSelection: !!text, fullText: false };
  },
  getRect(el) {
    const sel = el.ownerDocument.getSelection();
    return sel?.rangeCount ? sel.getRangeAt(0).getBoundingClientRect() : null;
  },
};

const ADAPTERS: Array<EditorAdapter> = [standard, richText, staticText];

export function resolveAdapter(el: Element | null): EditorAdapter {
  return ADAPTERS.find((a) => a.isApplicable(el)) ?? staticText;
}
