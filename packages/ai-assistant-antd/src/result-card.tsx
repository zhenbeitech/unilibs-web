import { useState } from 'react';
import { Button, Card, Input, Space, Spin, Typography } from 'antd';
import { diffWords } from '@zhenbei/unilibs-ai-assistant-core';
import type { AiAction } from '@zhenbei/unilibs-ai-assistant-core';
import type { ReactNode } from 'react';
import type { useAiStream } from './provider';

export interface AiResultCardProps {
  action: AiAction;
  originalText: string | null;
  stream: ReturnType<typeof useAiStream>;
  canApply: boolean;
  onApply: (mode: 'replace' | 'insert', resultText: string) => void;
  onRetry: (input: string | null) => void;
  onClose: () => void;
}

export function AiResultCard(props: AiResultCardProps): React.JSX.Element {
  const { action, stream } = props;
  const [copied, setCopied] = useState(false);
  const [extra, setExtra] = useState('');
  // 当前选中的 tone（乐观更新：点击即高亮，不等流返回）；组件卸载即随 onClose 消失，无需重置
  const [activeTone, setActiveTone] = useState<string | null>(null);

  const copy = async () => {
    await navigator.clipboard.writeText(stream.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  let body: ReactNode;
  if (stream.status === 'loading') body = <Spin size='small' />;
  else if (stream.status === 'error') body = <Typography.Text type='danger'>{stream.error ?? 'AI 请求失败'}</Typography.Text>;
  else if (action.revise && props.originalText && props.originalText.trim() === stream.text.trim()) {
    body = <Typography.Text type='success'>无需修改，原文已经很好了</Typography.Text>;
  } else if (action.revise && props.originalText && stream.status === 'done') {
    body = diffWords(props.originalText, stream.text).map((t, i) => (
      <span key={i} style={
        t.type === 'ins' ? { background: 'rgba(82,196,26,0.15)', color: '#389e0d' }
        : t.type === 'del' ? { textDecoration: 'line-through', color: '#999' } : undefined}>
        {t.text}{' '}
      </span>
    ));
  } else body = <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>{stream.text}</Typography.Paragraph>;

  return (
    <Card size='small' title={`AI ${action.label}`}
      extra={<Button type='text' size='small' onClick={props.onClose}>关闭</Button>} style={{ width: 360 }}>
      {action.tones && (
        <Space wrap style={{ marginBottom: 8 }}>
          {action.tones.map((tone) => (
            <Button key={tone} size='small' shape='round' type={activeTone === tone ? 'primary' : 'default'}
              onClick={() => { setActiveTone(tone); props.onRetry(tone); }}>{tone}</Button>
          ))}
        </Space>
      )}
      <div style={{ maxHeight: 220, overflow: 'auto', minHeight: 48 }}>{body}</div>
      <Space style={{ marginTop: 8 }}>
        {props.canApply && <Button size='small' type='primary' disabled={stream.status !== 'done'}
          onClick={() => props.onApply('replace', stream.text)}>替换</Button>}
        {props.canApply && <Button size='small' disabled={stream.status !== 'done'}
          onClick={() => props.onApply('insert', stream.text)}>插入</Button>}
        <Button size='small' onClick={copy} disabled={!stream.text}>{copied ? '已复制' : '复制'}</Button>
        <Button size='small' onClick={() => props.onRetry(null)}>重试</Button>
      </Space>
      <Input.Search size='small' style={{ marginTop: 8 }} placeholder='补充要求，回车重新生成'
        value={extra} onChange={(e) => setExtra(e.target.value)}
        onSearch={() => props.onRetry(extra.trim() || null)} enterButton='生成' />
    </Card>
  );
}
