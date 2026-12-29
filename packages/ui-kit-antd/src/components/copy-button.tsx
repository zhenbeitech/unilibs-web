import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useEffect, useState } from 'react';

/**
 * 缺省复制实现（骨 copyText 逻辑内联 + execCommand 降级）：
 * navigator.clipboard 优先；不可用/失败（非安全上下文、隐私模式等）静默降级
 * 到隐藏 textarea + document.execCommand('copy')，返回是否成功。
 */
async function copyTextByDefault(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }
}

export interface CopyButtonProps {
  /** 要复制的文本 */
  text: string;
  /** 未复制态文案 */
  label?: string;
  /** 复制实现口：宿主可注入（如 @zhenbei/unilibs-web-utils/clipboard 版 copyText）；缺省用内置降级实现 */
  onCopy?: (text: string) => Promise<boolean> | boolean;
}

/**
 * 复制按钮：成功后短暂显示已复制反馈（1.5s 回落）
 *
 * 上移自家族 console sidebar 壳件（2026-10-07）：lucide-react 图标换已依赖的
 * @ant-design/icons（不新增第三方依赖），宿主侧成功色 CSS 变量不再带入
 * （kit 中性），复制实现经 onCopy 口注入、行为与骨一致。
 */
export function CopyButton({ text, label = '复制', onCopy }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      size='small'
      icon={copied ? <CheckOutlined style={{ fontSize: 12 }} /> : <CopyOutlined style={{ fontSize: 12 }} />}
      onClick={() => {
        void Promise.resolve(onCopy ? onCopy(text) : copyTextByDefault(text)).then((ok) => ok && setCopied(true));
      }}
    >
      {copied ? '已复制' : label}
    </Button>
  );
}
