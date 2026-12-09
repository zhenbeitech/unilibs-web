import type { CSSProperties, ReactNode } from 'react';

/**
 * virtual:taro/components 的测试替身：映射为普通 DOM 元素，
 * 让 @testing-library/react 能以语义角色断言渲染结果。
 * 除事件/className/style/children 外的 Taro 专属 props（catchMove 等）静默丢弃
 * （React 对 div 不认识的属性会告警，不透传即无噪音）。
 */

type BaseProps = {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: (event: unknown) => void;
};

function domProps(props: BaseProps & Record<string, unknown>) {
  const { children: _children, className, style, onClick, ...rest } = props;
  void rest;
  return { className, style, onClick };
}

function passthrough(tag: string, extra?: (props: Record<string, unknown>) => Record<string, unknown>) {
  function Component(props: BaseProps & Record<string, unknown>) {
    const { children, ...rest } = props;
    return (
      <div data-taro={tag} {...domProps(rest)} {...(extra?.(props) ?? {})}>
        {children}
      </div>
    );
  }
  Component.displayName = tag;
  return Component;
}

export const View = passthrough('view');
export const Text = passthrough('text');
export const Button = passthrough('button', (props) => ({
  'data-open-type': typeof props.openType === 'string' ? props.openType : undefined,
  'data-hover-class': typeof props.hoverClass === 'string' ? props.hoverClass : undefined,
}));
