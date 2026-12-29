import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Popover } from 'antd';
import {
  createOverlayEngine, resolveAdapter, startFieldScanner,
} from '@zhenbei/unilibs-ai-assistant-core';
import { useAiAssistant, useAiStream } from './provider';
import { AiResultCard } from './result-card';
import type { AiAction } from '@zhenbei/unilibs-ai-assistant-core';

/** 创造性动作产出不稳定，不写结果缓存（spec §4.1）。 */
const CREATIVE = new Set(['polish', 'expand', 'tone', 'continue']);

/** 点动作瞬间的选区快照：standard 记 selectionStart/End，richText clone Range，staticText 不适用。 */
interface Snapshot { fullText: boolean; selStart: number; selEnd: number; range: Range | null }

/**
 * 字段圆点（spec §4.1）：Provider 树内挂载一次。hover/focusin 已注册字段宿主时，
 * 经 overlay engine 在宿主 corner 挂 22px 圆点；点圆点展开动作菜单，
 * 点动作 → 快照选区 → 取词 → 流式 invoke → AiResultCard → 回写。
 */
export function AiFieldDot(): React.JSX.Element | null {
  const { enabled, registry, cache } = useAiAssistant();
  const stream = useAiStream();
  const engineRef = useRef<ReturnType<typeof createOverlayEngine> | null>(null);
  const targetsRef = useRef(new Set<HTMLElement>());
  const activeHostRef = useRef<HTMLElement | null>(null);
  const dotRef = useRef<HTMLButtonElement | null>(null);
  /** engine 的浮层容器：圆点 portal 与 Popover 弹层都挂在这里，随 engine 同生共死。 */
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const [activeHost, setActiveHost] = useState<HTMLElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentAction, setCurrentAction] = useState<AiAction | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [originalText, setOriginalText] = useState('');
  activeHostRef.current = activeHost;

  // 引擎 + 字段扫描：enabled 时建立，卸载/关闭时拆干净
  useEffect(() => {
    if (!enabled) return;
    const engine = createOverlayEngine();
    engineRef.current = engine;
    // 探针借一次 mount 拿到引擎容器：React portal 挂进同一容器后，
    // engine.mount 圆点只是同容器 appendChild（DOM 无 reparent），React 卸载仍安全
    const probe = document.createElement('span');
    const probeHandle = engine.mount(probe, () => probe.getBoundingClientRect(), { mode: 'corner' });
    const layerEl = probe.parentElement;
    probeHandle.destroy();
    if (layerEl) setLayer(layerEl);
    const scanner = startFieldScanner({
      onTargetAdded: (t) => { targetsRef.current.add(t.element); },
      onTargetRemoved: (el) => {
        targetsRef.current.delete(el);
        if (activeHostRef.current === el) { setActiveHost(null); setMenuOpen(false); setCurrentAction(null); }
      },
      excluded: (el) => el.closest('.ai-ignore') !== null,
    });
    return () => { scanner.stop(); engine.destroy(); engineRef.current = null; setLayer(null); };
  }, [enabled]);

  // 事件委托：document 级 mouseover/focusin 命中已注册目标即激活；
  // mouseout 移出且未聚焦、未开面板时隐藏（relatedTarget 落在浮层内不隐藏）
  useEffect(() => {
    if (!enabled) return;
    const registered = (t: EventTarget | null): t is HTMLElement =>
      t instanceof HTMLElement && targetsRef.current.has(t);
    const activate = (h: HTMLElement) => {
      if (h !== activeHostRef.current) { setMenuOpen(false); setCurrentAction(null); }
      setActiveHost(h);
    };
    const onOver = (e: MouseEvent) => { if (registered(e.target)) activate(e.target); };
    const onFocus = (e: FocusEvent) => { if (registered(e.target)) activate(e.target); };
    const onOut = (e: MouseEvent) => {
      const host = activeHostRef.current;
      if (!host || menuOpen || currentAction) return;
      if (!(e.target instanceof Node) || !host.contains(e.target)) return;
      if (e.relatedTarget instanceof Node && layer?.contains(e.relatedTarget)) return;
      const focusEl = document.activeElement;
      if (focusEl && (focusEl === host || host.contains(focusEl))) return;
      setActiveHost(null);
    };
    document.addEventListener('mouseover', onOver);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('mouseout', onOut);
    return () => {
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('mouseout', onOut);
    };
  }, [enabled, menuOpen, currentAction, layer]);

  // 圆点浮层：activeHost 存在时以 corner 模式挂在引擎容器内（22px，贴宿主右下角）
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !activeHost || !dotRef.current) return;
    const host = activeHost;
    const handle = engine.mount(dotRef.current, () => host.getBoundingClientRect(), {
      mode: 'corner', size: { width: 22, height: 22 },
    });
    return () => handle.destroy();
  }, [activeHost, layer]);

  const takeSnapshot = useCallback((host: HTMLElement): Snapshot => {
    if (host.tagName === 'TEXTAREA') {
      const ta = host as HTMLTextAreaElement;
      const hasSel = (ta.selectionStart ?? 0) !== (ta.selectionEnd ?? 0);
      return { fullText: !hasSel, selStart: ta.selectionStart ?? 0, selEnd: ta.selectionEnd ?? 0, range: null };
    }
    const sel = document.getSelection();
    return {
      fullText: !sel?.toString(), selStart: 0, selEnd: 0,
      range: sel?.rangeCount ? sel.getRangeAt(0).cloneRange() : null,
    };
  }, []);

  const invokeAction = useCallback(async (host: HTMLElement, action: AiAction, input: string | null) => {
    const adapter = resolveAdapter(host);
    const snap = takeSnapshot(host); // 不变量①：快照先于取词
    const got = adapter.getText(host);
    setSnapshot(snap);
    setOriginalText(got.text);
    setCurrentAction(action);
    await stream.start({ action: action.id, scope: 'FIELD', pageKey: null, text: got.text, input });
  }, [stream, takeSnapshot]);

  // 缓存写入：非创造性动作 done 后落缓存（key = action|text|input，v1 input 恒空）
  // deps 故意只看 stream.status/stream.text：currentAction/originalText 取当次快照，
  // 多列依赖会在动作进行中重复触发判定（骨架同款写法）
  useEffect(() => {
    if (stream.status === 'done' && currentAction && !CREATIVE.has(currentAction.id) && originalText) {
      cache.set(`${currentAction.id}|${originalText}|`, stream.text);
    }
  }, [stream.status, stream.text]);

  const applyResult = useCallback((mode: 'replace' | 'insert', resultText: string) => {
    if (!activeHost || !snapshot) return;
    const adapter = resolveAdapter(activeHost);
    // 不变量②：回写前先还原选区快照（standard → selectionStart/End；richText → Range）
    if (activeHost.tagName === 'TEXTAREA') {
      const ta = activeHost as HTMLTextAreaElement;
      ta.focus();
      ta.setSelectionRange(snapshot.selStart, snapshot.selEnd);
      if (mode === 'insert') ta.setSelectionRange(snapshot.selStart, snapshot.selStart); // 插入落光标处
    } else if (snapshot.range) {
      activeHost.focus();
      const sel = document.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(snapshot.range);
    }
    // 不变量③：native setter 写回走 core 的 applyReplace，此处不绕过
    adapter.applyReplace?.(activeHost, snapshot.fullText && mode === 'replace', resultText);
    setMenuOpen(false);
    setCurrentAction(null);
    setActiveHost(null);
  }, [activeHost, snapshot]);

  // 不变量④：enabled=false 全树不渲染任何浮层
  if (!enabled || !layer || !activeHost) return null;

  const actions = registry.list('FIELD', {
    route: location.pathname,
    field: activeHost.getAttribute('data-ai-field') ?? undefined,
  });
  const fieldText = resolveAdapter(activeHost).getText(activeHost).text;
  const menuContent = (
    // user-select:none：AI 弹窗文字不可选（选它不该再触发选中工具条）；输入框除外
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 260, alignItems: 'center', userSelect: 'none' }}>
      {actions.map((a) => (
        <button key={a.id} type='button' disabled={!fieldText}
          style={{ padding: '2px 8px', cursor: fieldText ? 'pointer' : 'not-allowed' }}
          onClick={() => { void invokeAction(activeHost, a, null); }}>
          {a.label}
        </button>
      ))}
      {!fieldText && <span style={{ color: '#999', fontSize: 12 }}>输入内容后可用</span>}
    </div>
  );

  return createPortal(
    <Popover
      open={menuOpen || !!currentAction}
      trigger={[]}
      placement='bottomRight'
      getPopupContainer={() => layer}
      content={currentAction ? (
        <AiResultCard
          action={currentAction}
          originalText={originalText}
          stream={stream}
          canApply
          onApply={applyResult}
          onRetry={(input) => { if (activeHost) void invokeAction(activeHost, currentAction, input); }}
          onClose={() => { setMenuOpen(false); setCurrentAction(null); }}
        />
      ) : menuContent}
    >
      <button
        ref={dotRef}
        type='button'
        aria-label='AI'
        style={{
          width: 22, height: 22, borderRadius: '50%', border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg,#722ed1,#2f54eb)', color: '#fff', fontSize: 11,
          lineHeight: '22px', padding: 0, opacity: menuOpen || currentAction ? 0.95 : 0.55,
        }}
        onMouseEnter={() => setMenuOpen(true)}
        onClick={() => setMenuOpen(true)}
      >
        AI
      </button>
    </Popover>,
    layer,
  );
}
