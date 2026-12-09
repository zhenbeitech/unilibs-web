/**
 * Connector 品牌图标映射（Console 端）
 *
 * 统一管理所有 connector type 的品牌图标和颜色。
 * 图标本身是单色 SVG，通过 CSS color 属性设置品牌色。
 */
import { SiQq, SiWechat } from 'react-icons/si';
import { TbBrandMiniprogram } from 'react-icons/tb';
import { MessageOutlined } from '@ant-design/icons';
import type { JSX } from 'react';

/** 企业微信 logo（Arcticons） */
function WecomIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
    >
      <path d="M34.445 19.721c-.815-6.302-7.03-11.07-14.43-11.071h0c-8.017 0-14.517 5.57-14.517 12.442v.002c.005 3.548 1.778 6.926 4.872 9.284l-.78 5.359l5.842-2.865c1.476.43 3.024.655 4.584.664c1.267 0 2.53-.143 3.754-.424" />
      <path d="M33.277 26.91a2.231 2.231 0 1 1 3.156-3.155c.217.217.436.46.494.709c.07.297.072.611.151.913c.366 1.391 1.29 2.687 1.914 3.309c.336.334.395.736.174.957s-.624.163-.958-.173c-.621-.625-1.917-1.548-3.308-1.914c-.302-.08-.616-.082-.913-.151m-1.233 11.076a2.231 2.231 0 1 0 3.155-3.156c-.217-.217-.46-.436-.709-.494c-.297-.07-.61-.072-.913-.151c-1.39-.367-2.687-1.29-3.308-1.914c-.334-.336-.736-.395-.958-.174c-.22.222-.162.624.174.958c.625.621 1.547 1.917 1.914 3.308c.08.302.081.616.15.913Zm6.154-7.862a2.231 2.231 0 1 1 3.155 3.156c-.217.217-.46.436-.709.494c-.297.07-.611.072-.913.152c-1.391.366-2.687 1.289-3.308 1.913c-.334.336-.737.395-.958.174s-.162-.624.174-.958c.624-.62 1.547-1.917 1.913-3.308c.08-.302.082-.616.152-.913Zm-11.076-1.233a2.231 2.231 0 1 0 3.156 3.155c.217-.218.436-.46.494-.71c.07-.297.072-.61.151-.912c.367-1.392 1.29-2.688 1.914-3.309c.336-.334.395-.736.174-.958c-.221-.22-.624-.162-.958.174c-.62.625-1.917 1.547-3.308 1.914c-.302.08-.616.081-.913.15" />
    </svg>
  );
}

export interface ConnectorIconStyle {
  /** 主图标 */
  icon: JSX.Element;
  /** 主题色 */
  color: string;
  /** 显示名称 */
  label: string;
}

const CONNECTOR_STYLES: Record<string, ConnectorIconStyle> = {
  wecom: {
    icon: <WecomIcon />,
    color: '#2b6cb0',
    label: '企业微信',
  },
  weopen: {
    icon: <SiWechat />,
    color: '#07c160',
    label: '微信开放平台',
  },
  weoa: {
    icon: <SiWechat />,
    color: '#07c160',
    label: '微信公众号',
  },
  weapp: {
    icon: <TbBrandMiniprogram />,
    color: '#07c160',
    label: '微信小程序',
  },
  qq: {
    icon: <SiQq />,
    color: '#12b7f5',
    label: 'QQ',
  },
};

/**
 * 获取 connector 品牌图标
 */
export function getConnectorIcon(type: string, size = 16): JSX.Element {
  const style = CONNECTOR_STYLES[type];
  if (!style) {
    return <MessageOutlined style={{ fontSize: size }} />;
  }
  return (
    <span style={{ color: style.color, display: 'inline-flex', alignItems: 'center' }}>
      {typeof style.icon.type === 'function'
        ? <style.icon.type {...style.icon.props} size={size} />
        : style.icon
      }
    </span>
  );
}

/**
 * 获取 connector 颜色
 */
export function getConnectorColor(type: string): string {
  return CONNECTOR_STYLES[type]?.color ?? '#666';
}

/**
 * 获取 connector 显示名称
 */
export function getConnectorLabel(type: string): string {
  return CONNECTOR_STYLES[type]?.label ?? type;
}

/**
 * 获取 connector 图标样式（含 bg 和 color）
 */
export function getConnectorIconStyle(type: string): { bg: string; color: string } {
  const color = getConnectorColor(type);
  return {
    bg: `${color}15`,
    color,
  };
}
