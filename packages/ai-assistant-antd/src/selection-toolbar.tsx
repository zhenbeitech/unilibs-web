import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Popover } from 'antd';
import {
  BUILTIN_SELECTION_ACTIONS, createOverlayEngine, startSelectionWatcher,
} from '@zhenbei/unilibs-ai-assistant-core';
import { useAiAssistant, useAiStream } from './provider';
import { AiResultCard } from './result-card';
import type { AiAction } from '@zhenbei/unilibs-ai-assistant-core';

/**
 * 选区锚点是否应忽略（不显示工具条）。导出仅供测试。
 * 三类忽略（spec §4.2 + 2026-09-07/08 联调反馈）：
 * ① 无选区；② 锚点在可编辑宿主内——core 适配器只认 textarea/contenteditable，
 * `<input>`（如 AI 弹窗的补充要求输入框）会落到 staticText 兜底而误显示，且 Chrome 把
 * input 选区的锚点投影到其包裹 div 上，closest('input') 不可靠，这里把包裹层一并按
 * DOM 语义判；③ 锚点在 AI 自有浮层（data-ai-overlay，含字段圆点/工具条/结果卡各自
 * 的 engine 容器——跨面不能靠 contains，只能靠属性）内，对 AI 弹窗再划选不再注入。
 */
export function selectionIgnored(layer: HTMLElement | null): boolean {
  const node = document.getSelection()?.anchorNode;
  if (!node) return true;
  const el = node.nodeType === 3 /* TEXT_NODE */ ? node.parentElement : (node as HTMLElement);
  if (!el) return true;
  if (el.closest('input, textarea, [contenteditable="true"], [contenteditable="plaintext-only"]')) {
    return true;
  }
  if (el.closest('[data-ai-overlay]')) return true;
  return !!layer && layer.contains(el);
}

/** 选区锚点 rect：多行取 getClientRects() 末行，0 个时退回 range 包围盒（spec §4.2）。 */
function selectionRect(): DOMRect | null {
  const sel = document.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const rects = range.getClientRects();
  if (rects.length > 0) return rects[rects.length - 1] ?? null;
  return range.getBoundingClientRect();
}

/** watcher 回调瞬间一次取齐的选区快照：渲染期不再读 DOM。 */
interface SelectionSpot { text: string; rect: DOMRect | null; inEditable: boolean }

/**
 * 追问动作固定 ask（spec §4.2）：补充要求回车/生成不重放点按动作，而是固定走
 * 内置 SELECTION 动作表里的 ask 条目——请求为 { action:'ask', input, text: 选区 }。
 * id 以 core 的 BUILTIN_SELECTION_ACTIONS 为唯一来源，字面量仅兜底。
 */
const ASK_ACTION: AiAction = BUILTIN_SELECTION_ACTIONS.find((a) => a.id === 'ask')
  ?? { id: 'ask', label: '针对此段提问', scope: 'SELECTION' };

/**
 * 选中工具条（spec §4.2）：渲染文本划选 → 紧凑动作条经 overlay engine 以 at 模式
 * 挂选区末行右下角；点动作 → SELECTION 语义流式请求 + 结果卡（canApply=false，
 * 渲染文本不可回写，只有复制/追问/重试）。可编辑宿主内的选区绝不显示工具条；
 * 选区消失或点击页面空白即隐藏工具条与面板。
 */
export function AiSelectionToolbar(): React.JSX.Element | null {
  const { enabled } = useAiAssistant();
  const { status, text, error, start, abort, reset } = useAiStream();
  const engineRef = useRef<ReturnType<typeof createOverlayEngine> | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  /** engine 的浮层容器：工具条 portal 与结果卡弹层同挂此处，随 engine 同生共死（T9 同款）。 */
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const [spot, setSpot] = useState<SelectionSpot | null>(null);
  const [action, setAction] = useState<AiAction | null>(null);
  /** 面板钉住的选区文本：选区塌陷（点进补充要求输入框）后追问仍带原选区。 */
  const [activeText, setActiveText] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const engine = createOverlayEngine();
    engineRef.current = engine;
    // 探针借一次 mount 拿引擎容器（同 field-dot）：portal 与 engine.mount 落同一容器，DOM 无 reparent
    const probe = document.createElement('span');
    const probeHandle = engine.mount(probe, () => probe.getBoundingClientRect(), { mode: 'corner' });
    const layerEl = probe.parentElement;
    probeHandle.destroy();
    setLayer(layerEl ?? null);
    const watcher = startSelectionWatcher({
      onSelection: (sel) => {
        if (!sel) { setSpot(null); return; }
        // 新选区清掉上一轮钉住的文本；文本/rect/忽略判定在回调瞬间取齐
        setActiveText(null);
        setSpot({ text: sel.text, rect: selectionRect() ?? sel.rect, inEditable: selectionIgnored(layerEl) });
      },
    });
    return () => {
      watcher.stop(); engine.destroy(); engineRef.current = null;
      setLayer(null); setSpot(null); setAction(null); setActiveText(null);
    };
  }, [enabled]);

  // 点击页面空白（工具条/面板之外）→ 收起工具条并关闭面板（中断进行中的流）
  useEffect(() => {
    if (!enabled || !layer) return undefined;
    const onPointerDown = (e: Event) => {
      if (e.target instanceof Node && layer.contains(e.target)) return;
      setSpot(null); setAction(null); setActiveText(null); reset();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [enabled, layer, reset]);

  const visible = !!spot && !spot.inEditable;

  // 工具条定位：visible 且有锚点 rect 时经 engine 以 at 模式挂选区末行右下角。
  // 不在 effect cleanup 里 handle.destroy()：那会把 React portal 正在管理的 bar 从 DOM 摘下，
  // 卸载时 removeChild 直接 NotFoundError；重复 mount 覆盖同 key 条目，清理由 engine.destroy 统一做
  useEffect(() => {
    const engine = engineRef.current;
    const bar = barRef.current;
    if (!engine || !layer || !bar || !visible || !spot?.rect) return undefined;
    const rect = spot.rect;
    engine.mount(bar, () => rect, { mode: 'at', size: { width: 320, height: 30 } });
    return undefined;
  }, [visible, spot, layer]);

  if (!enabled || !layer) return null;

  const run = async (a: AiAction, input: string | null) => {
    const selection = activeText ?? spot?.text;
    if (!selection) return;
    setActiveText(selection);
    setAction(a);
    await start({ action: a.id, scope: 'SELECTION', text: selection, input });
  };

  return createPortal(
    <Popover
      open={!!action}
      trigger={[]}
      placement='bottomRight'
      getPopupContainer={() => layer}
      content={action ? (
        <AiResultCard
          action={action}
          originalText={null}
          stream={{ status, text, error, start, abort, reset }}
          canApply={false}
          onApply={() => undefined}
          onRetry={(input) => { void run(ASK_ACTION, input); }}
          onClose={() => { setAction(null); setActiveText(null); reset(); }}
        />
      ) : null}
    >
      {/* onMouseDown preventDefault：点工具条按钮不塌陷选区，工具条与面板锚点保持稳定 */}
      <div
        ref={barRef}
        onMouseDown={(e) => e.preventDefault()}
        style={{ display: visible ? 'flex' : 'none', gap: 2, alignItems: 'center',
          background: '#fff', color: 'rgba(0,0,0,0.88)', fontSize: 13, userSelect: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)', borderRadius: 6, padding: '2px 4px' }}
      >
        {visible && BUILTIN_SELECTION_ACTIONS.map((a) => (
          <button
            key={a.id}
            type='button'
            style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px 6px',
              color: 'inherit', font: 'inherit', whiteSpace: 'nowrap' }}
            onClick={() => { void run(a, null); }}
          >
            {a.label}
          </button>
        ))}
      </div>
    </Popover>,
    layer,
  );
}
