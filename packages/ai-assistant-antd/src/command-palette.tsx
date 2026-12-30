import { useEffect, useMemo, useRef, useState } from 'react';
import { App, Input, Modal, Typography } from 'antd';
import { resolveAdapter } from '@zhenbei/unilibs-ai-assistant-core';
import { useAiAssistant } from './provider';
import type { InputRef } from 'antd';

export interface AiCommandPaletteProps {
  /** 「随手问」出口：接线层 nonce 化后连到 AiPageBall 的 externalAsk */
  onAsk?: (question: string) => void;
}

/** 开面板瞬间的宿主上下文快照：FIELD 看聚焦宿主，SELECTION 看当前选区（不变量③置灰依据）。 */
interface HostSpot { field: boolean; selection: boolean }

/** 聚焦宿主是否为字段类（与 field-dot 同一判定源 resolveAdapter：≠ staticText 即可编辑宿主）。 */
function fieldHostFocused(): boolean {
  const el = document.activeElement;
  return el instanceof HTMLElement && resolveAdapter(el).id !== 'staticText';
}

function hasSelection(): boolean {
  return !!document.getSelection()?.toString();
}

/**
 * Cmd+K 命令面板（spec §4.4）：搜动作 + 随手问。
 *
 * 全局 keydown 走 document capture；spec 冲突规则（页面绑定优先）以「事件到达时
 * defaultPrevented 已为 true 则让位」实现——页面若注册更早的 capture 并 preventDefault，
 * 本监听直接跳过。Esc 关闭同样由本监听自理（不依赖 antd Modal 键盘链路，捕获序确定），
 * 且仅在面板打开时 stopPropagation 吞掉，关着时 Esc 原样放行给页面。
 *
 * 面板打开期间与选中工具条/字段圆点无监听冲突（不变量⑤）：本组件只挂 keydown capture，
 * 与工具条（pointerdown）、圆点（mouseover/focusin/mouseout）无事件交集；Modal 遮罩挡住
 * 页面指针，浮层无从新触发。唯一交叠是面板列表内划选文本会喂给 selection watcher、
 * 令工具条盖到面板上——以列表容器 onMouseDown preventDefault 阻止选区起点落在面板内
 * （selection-toolbar 同款手法），watcher 永远看不到面板锚定的选区，无需跨组件耦合。
 */
export function AiCommandPalette(props: AiCommandPaletteProps): React.JSX.Element | null {
  const { enabled, registry } = useAiAssistant();
  // 仓库 eslint 封死 antd 静态 message（独立 root 渲染，主题/locale 失效），组件内一律走
  // App.useApp()。宿主未包 antd <App> 时为空 stub，可选链调用安全降级为无提示
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [spot, setSpot] = useState<HostSpot>({ field: false, selection: false });
  const inputRef = useRef<InputRef | null>(null);
  const openRef = useRef(false); // 渲染期同步（field-dot 同款）：keydown 回调读实时开合态
  openRef.current = open;

  useEffect(() => {
    if (!enabled) return; // 不变量①：disabled 不挂全局 keydown
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (e.defaultPrevented) return; // 页面自身绑定已抢占，让位（spec §4.4）
        // 宿主快照取按键瞬间（焦点尚在页面元素上，先于焦点移入面板输入框）
        setSpot({ field: fieldHostFocused(), selection: hasSelection() });
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key === 'Escape' && openRef.current) {
        e.stopPropagation(); // 面板是最顶层浮层：Esc 只归面板，不再落向页面处理器
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [enabled]);

  // 不变量②：打开时焦点入输入框。antd Modal 内容首次挂载后常驻（不随关闭销毁），
  // autoFocus 只在首开生效，重开靠本 effect 兜底
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // 动作全量（不变量③：FIELD+SELECTION 合并去重 by id，同 id 保留 FIELD 条目）；open 变化
  // 时重算，拿到最新路由/配置。location 只在面板打开瞬间读一次，渲染期不再读 DOM/地址
  const allActions = useMemo(() => {
    const route = location.pathname;
    const seen = new Set<string>();
    return [...registry.list('FIELD', { route }), ...registry.list('SELECTION', { route })]
      .filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
  }, [registry, open]);

  if (!enabled) return null; // 不变量①：不渲染

  const q = query.trim();
  const actions = q ? allActions.filter((a) => a.label.includes(q) || a.id.includes(q)) : allActions;
  const askNow = () => {
    const question = query.trim();
    if (!question) return;
    setOpen(false);
    setQuery('');
    // 不变量④：PAGE 语义请求（pageKey/business 取 currentPageContext）在 AiPageBall.ask
    // 组装并锁定（T11 测试）——面板只经 onAsk 交出问题，避免两处组装漂移
    props.onAsk?.(question);
  };

  return (
    <>
      {/* 组件自有开合信号，必须放 Modal 之外：rc-dialog 关闭后冻结内容子树的渲染（仅 CSS 隐藏），
          Modal 内元素属性不再随 state 更新——jsdom 动画终态不可断言，测试读此信号（T10 先例） */}
      <span data-palette-open={open ? 'true' : 'false'} hidden aria-hidden />
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} width={480} title='AI 命令面板'>
        <Input
          ref={inputRef}
          autoFocus
          placeholder='搜索动作，或直接提问…'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') askNow(); }} // 回车优先随手问（spec §4.4）
        />
        {/* onMouseDown preventDefault：阻止面板内划选文本（不变量⑤，见组件注释），点击不受影响 */}
        <div style={{ marginTop: 8, maxHeight: 300, overflow: 'auto' }} onMouseDown={(e) => e.preventDefault()}>
          {q && (
            <Typography.Paragraph style={{ cursor: 'pointer', padding: '4px 8px', margin: 0,
              background: '#f0f5ff' }} onClick={askNow}>
              随手问：{q}
            </Typography.Paragraph>
          )}
          {actions.map((a) => {
            const disabled = a.scope === 'FIELD' ? !spot.field : !spot.selection;
            return (
              <Typography.Paragraph key={a.id} aria-disabled={disabled}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer', padding: '4px 8px', margin: 0,
                  color: disabled ? '#bbb' : undefined }}
              onClick={disabled ? undefined : () => {
                setOpen(false);
                // v1 面板只做入口与随手问：动作执行仍在字段圆点/选中工具条浮层上
                // （spec §4.4 直连执行属二批）；有宿主上下文时给出引导而非误发请求
                message.info?.('请先聚焦输入框或选中文本后再使用该动作');
              }}>
                {a.label}
              </Typography.Paragraph>
            );
          })}
          {actions.some((a) => (a.scope === 'FIELD' ? !spot.field : !spot.selection)) && (
            <Typography.Paragraph type='secondary' style={{ fontSize: 12, padding: '4px 8px', margin: 0 }}>
              请先聚焦输入框或选中文本
            </Typography.Paragraph>
          )}
        </div>
      </Modal>
    </>
  );
}
