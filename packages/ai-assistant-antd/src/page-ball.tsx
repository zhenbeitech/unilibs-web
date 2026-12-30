import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Drawer, Input, Typography } from 'antd';
import { currentPageContext } from './page-context';
import { useAiAssistant, useAiStream } from './provider';

export interface AiPageBallProps {
  /** Cmd+K「随手问」预填入口（接线层传入；nonce 变化触发） */
  externalAsk?: { question: string; nonce: number };
}

interface ChatTurn { role: 'user' | 'assistant'; content: string; }

/** 压过 antd Drawer 默认 zIndex(1000)：展开态球不被面板/遮罩盖住，仍可点按收起（不变量⑤）。 */
const BALL_Z_INDEX = 1100;

/**
 * 页面悬浮球 + 右侧问答 Drawer（spec §4.3）。球为固定定位（无宿主锚点），不进 overlay
 * engine——engine 只做「宿主 rect → absolute」的锚定定位（field-dot/selection-toolbar 路径），
 * 固定坐标元素经 engine 反而要伪造锚点并随滚动重算；这里直接 portal 到 body 一次挂载即可，
 * 同时隔离宿主侧 transform/overflow 对 fixed 定位的干扰。
 *
 * 请求语义（spec §6.1）：scope PAGE 的页面上下文走 `business` 结构化透传（采集器值或降噪
 * 提取降级），`text` 保持 null——该字段只承载宿主全文/选区；`pageKey` 有注册采集器时为
 * 采集键，未注册降级为 null。面板内纯问答渲染，无回写按钮（页面问答无宿主，canApply=false 语义）。
 */
export function AiPageBall(props: AiPageBallProps): React.JSX.Element | null {
  const { enabled } = useAiAssistant();
  const stream = useAiStream();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<Array<ChatTurn>>([]);
  const [draft, setDraft] = useState('');

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q) return;
    setHistory((h) => [...h, { role: 'user', content: q }]);
    setDraft('');
    const ctx = currentPageContext();
    await stream.start({ action: 'ask', scope: 'PAGE', pageKey: ctx.pageKey, text: null,
      business: ctx.business, input: q });
  };

  // 完成态把整条回答入史。deps 故意只看 stream.status：流式期间的实时气泡由 stream.text
  // 直接渲染，入史只取当次终值——text 入 deps 会在流式增量中重复触发判定（骨架同款写法）
  useEffect(() => {
    if (stream.status === 'done' && stream.text) {
      setHistory((h) => [...h, { role: 'assistant', content: stream.text }]);
    }
  }, [stream.status]);

  // Cmd+K 随手问 → 打开抽屉并发起提问（deps 只看 nonce：变化即视为一次新预填指令）。
  // T11 评审 carry-forward：enabled=false 不响应 externalAsk（不变量①）；lastAskNonceRef
  // 记录已处理 nonce——StrictMode dev 双挂载下「挂载即带 nonce」的两次 effect 只发起一次
  const lastAskNonceRef = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    const nonce = props.externalAsk?.nonce ?? 0;
    if (!nonce || lastAskNonceRef.current === nonce) return;
    lastAskNonceRef.current = nonce;
    setOpen(true);
    void ask(props.externalAsk!.question);
  }, [props.externalAsk?.nonce, enabled]);

  // 不变量①：enabled=false 不渲染球（无任何全局监听可挂，组件本身零 document 级监听）
  if (!enabled) return null;

  const streaming = stream.status === 'loading' || stream.status === 'streaming';
  // 不变量⑤：球常驻可点——开面板；展开态再点即收起。关面板一律中断进行中的流（spec §7）
  const toggle = () => {
    if (open) stream.abort();
    setOpen(!open);
  };

  const bubbleStyle: React.CSSProperties = {
    maxWidth: '85%', background: '#f5f5f5', borderRadius: 8,
    padding: '6px 10px', marginBottom: 0, whiteSpace: 'pre-wrap',
  };

  return createPortal(
    <>
      <button type='button' aria-label='对本页提问' aria-expanded={open} onClick={toggle}
        style={{ position: 'fixed', right: 24, bottom: 96, width: 40, height: 40, borderRadius: '50%',
          border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#722ed1,#2f54eb)',
          color: '#fff', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.2)', zIndex: BALL_Z_INDEX }}>
        AI
      </button>
      <Drawer title='对本页提问' open={open} size={420}
        onClose={() => { stream.abort(); setOpen(false); }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {history.map((t, i) => (
            <Typography.Paragraph key={i} style={{
              ...bubbleStyle, alignSelf: t.role === 'user' ? 'flex-end' : 'flex-start',
              background: t.role === 'user' ? '#e6f4ff' : '#f5f5f5' }}>
              {t.content}
            </Typography.Paragraph>
          ))}
          {streaming && (
            <Typography.Paragraph style={{ ...bubbleStyle, alignSelf: 'flex-start' }}>
              {stream.text || '…'}
            </Typography.Paragraph>
          )}
          {stream.status === 'error' && (
            <Typography.Paragraph type='danger' style={{ marginBottom: 0 }}>{stream.error}</Typography.Paragraph>
          )}
        </div>
        {/* right 让开球所在列（fixed right:24 + 40px），最大行数时输入框不与悬浮球叠压 */}
        <div style={{ position: 'absolute', bottom: 16, left: 16, right: 64 }}>
          <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} value={draft} placeholder='向 AI 提问…'
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void ask(draft); } }} />
        </div>
      </Drawer>
    </>,
    document.body,
  );
}
