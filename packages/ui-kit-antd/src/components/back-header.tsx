import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import type { CSSProperties, ReactNode } from 'react';

export interface BackHeaderProps {
  title: ReactNode;
  onBack: () => void;
  backText?: ReactNode;
  extra?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** Page-level back navigation in the legacy console's "返回 / 当前内容" shape. */
export function BackHeader({ title, onBack, backText = '返回', extra, className, style }: BackHeaderProps) {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        minHeight: 24,
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        ...style,
      }}
    >
      <div style={{ display: 'flex', minWidth: 0, alignItems: 'center' }}>
        <Button
          type='link'
          aria-label='返回'
          icon={<ArrowLeftOutlined />}
          onClick={onBack}
          style={{ height: 24, paddingInline: 0, fontSize: 16, fontWeight: 600 }}
        >
          {backText}
        </Button>
        <Typography.Text type='secondary' style={{ marginInline: 8, fontSize: 16, lineHeight: '24px' }}>
          /
        </Typography.Text>
        <Typography.Text
          strong
          style={{
            display: 'block',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: 16,
            lineHeight: '24px',
          }}
        >
          {title}
        </Typography.Text>
      </div>
      {extra ? <div style={{ flex: 'none' }}>{extra}</div> : null}
    </div>
  );
}
