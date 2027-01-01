import { MessageIcon } from '@zhenbei/unilibs-icons';
import type { JSX } from 'react';

function WecomSvg({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox='0 0 48 48'
      width={size}
      height={size}
      fill='none'
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      strokeWidth={3}
      aria-hidden='true'
    >
      <path d='M34.445 19.721c-.815-6.302-7.03-11.07-14.43-11.071h0c-8.017 0-14.517 5.57-14.517 12.442v.002c.005 3.548 1.778 6.926 4.872 9.284l-.78 5.359l5.842-2.865c1.476.43 3.024.655 4.584.664c1.267 0 2.53-.143 3.754-.424' />
      <circle cx='35' cy='28' r='2.5' fill='currentColor' />
      <circle cx='35' cy='38' r='2.5' fill='currentColor' />
      <circle cx='40' cy='33' r='2.5' fill='currentColor' />
      <circle cx='30' cy='33' r='2.5' fill='currentColor' />
    </svg>
  );
}

function WechatSvg({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox='0 0 24 24' width={size} height={size} fill='currentColor' aria-hidden='true'>
      <path d='M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z' />
    </svg>
  );
}

function MiniprogramSvg({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox='0 0 24 24' width={size} height={size} fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden='true'>
      <circle cx='12' cy='12' r='9' />
      <path d='M9.5 14.5a2.5 2.5 0 1 1 2.5-2.5v2.5' />
      <path d='M14.5 9.5a2.5 2.5 0 1 1-2.5 2.5V9.5' />
    </svg>
  );
}

function QqSvg({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox='0 0 24 24' width={size} height={size} fill='currentColor' aria-hidden='true'>
      <path d='M12 2C7.8 2 6 5.4 6 9.3c0 .8-.2 1.7-.7 2.4-.8 1.2-1.8 2.6-1.5 3.6.3.9 1.3.4 2.1-.6.3.9.9 1.7 1.7 2.3-.7.4-1.3.9-1.3 1.4 0 .8 1.3 1.6 3.2 1.6 1 0 1.8-.3 2.5-.7.7.4 1.5.7 2.5.7 1.9 0 3.2-.8 3.2-1.6 0-.5-.6-1-1.3-1.4.8-.6 1.4-1.4 1.7-2.3.8 1 1.8 1.5 2.1.6.3-1-.7-2.4-1.5-3.6-.5-.7-.7-1.6-.7-2.4C18 5.4 16.2 2 12 2z' />
    </svg>
  );
}

export interface ConnectorIconStyle {
  render: (size: number) => JSX.Element;
  color: string;
  label: string;
}

const CONNECTOR_STYLES: Record<string, ConnectorIconStyle> = {
  wecom: { render: (size) => <WecomSvg size={size} />, color: '#2b6cb0', label: '企业微信' },
  weopen: { render: (size) => <WechatSvg size={size} />, color: '#07c160', label: '微信开放平台' },
  weoa: { render: (size) => <WechatSvg size={size} />, color: '#07c160', label: '微信公众号' },
  weapp: { render: (size) => <MiniprogramSvg size={size} />, color: '#07c160', label: '微信小程序' },
  qq: { render: (size) => <QqSvg size={size} />, color: '#12b7f5', label: 'QQ' },
};

export function getConnectorIcon(type: string, size = 16): JSX.Element {
  const style = CONNECTOR_STYLES[type];
  if (!style) {
    return <MessageIcon style={{ width: size, height: size }} />;
  }
  return (
    <span style={{ color: style.color, display: 'inline-flex', alignItems: 'center' }}>
      {style.render(size)}
    </span>
  );
}

export function getConnectorColor(type: string): string {
  return CONNECTOR_STYLES[type]?.color ?? '#666666';
}

export function getConnectorLabel(type: string): string {
  return CONNECTOR_STYLES[type]?.label ?? type;
}

export function getConnectorIconStyle(type: string): { bg: string; color: string } {
  const color = getConnectorColor(type);
  return { bg: `${color}15`, color };
}
