/**
 * L3 · DOM kit（console）：UiKit 的 antd 实现。
 * tone → antd Tag color / Button type 的映射取值自 L0 令牌。
 */

import { Button as AntButton, Empty as AntEmpty, Tag as AntTag, Flex } from 'antd';

import { toneColors } from '@zhenbei/unilibs-design-tokens';
import type { Tone, UiKit } from '@zhenbei/unilibs-ui-kit-core';

const TAG_ANTD_COLOR: Record<Tone, string> = {
  primary: 'blue',
  success: 'green',
  warning: 'orange',
  error: 'red',
  neutral: 'default',
  info: 'blue',
  purple: 'purple',
};

export function createDomKit(): UiKit {
  return {
    View: (props) => <Flex {...props} style={{ display: 'flex', ...props.style }} />,
    Text: (props) => (
      <span className={props.className} style={props.style}>
        {props.children}
      </span>
    ),
    Button: (props) => (
      <AntButton type={props.tone === 'primary' ? 'primary' : 'default'} size={props.size === 'small' ? 'small' : 'middle'} onClick={props.onClick}>
        {props.text}
      </AntButton>
    ),
    Tag: (props) => (
      <AntTag color={TAG_ANTD_COLOR[props.tone]} style={{ color: TAG_ANTD_COLOR[props.tone] === 'default' ? undefined : toneColors[props.tone] }}>
        {props.text}
      </AntTag>
    ),
    Empty: (props) => <AntEmpty image={AntEmpty.PRESENTED_IMAGE_SIMPLE} description={props.description} />,
  };
}
