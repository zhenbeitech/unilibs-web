import { Button as TaroButton, View } from 'virtual:taro/components';
import type { CSSProperties, ComponentProps, ReactNode } from 'react';

/**
 * 自研按钮（零第三方组件库）。视觉口径对齐原 --nutui-button-* token 尺寸：
 * large 48px/17px 字、normal 44px/16px、small 32px/13px，圆角统一 --portal-btn-radius；
 * primary 品牌色、warning 琥珀（--portal-warning），outline 为描边次级。
 * View 实现，点击/禁用自管（active:* 仅 h5 有点击态，weapp 降级为无）。
 * openType 存在时透传原生 Button：weapp 的 open-type=share/chooseAvatar
 * 必须由原生 button 元素承载，此时样式交调用方覆写（原 button 默认皮用
 * 中和类清掉，::after 边框由 after:hidden 去除）。
 */

export type ButtonSize = 'large' | 'normal' | 'small';
export type ButtonType = 'primary' | 'warning' | 'default';
export type ButtonFill = 'solid' | 'outline' | 'none';

export type ButtonProps = {
  children?: ReactNode;
  size?: ButtonSize;
  block?: boolean;
  type?: ButtonType;
  fill?: ButtonFill;
  loading?: boolean;
  disabled?: boolean;
  /** 字符串入参（调用方只写 'share' 等字面量），透传前收敛到 Taro 的 OpenType 联合 */
  openType?: string;
  hoverClass?: string;
  className?: string;
  style?: CSSProperties;
  /** 事件形参保持 unknown：Taro 双端事件形状不同（ITouchEvent / DOM 事件） */
  onClick?: (event?: unknown) => void;
};

// 圆角不按尺码硬编码：统一挂 .pk-btn（border-radius 走 --portal-btn-radius，
// 随主题换形态——默认标准圆角 / 方角主题可覆盖）
const SIZE_CLASS: Record<ButtonSize, string> = {
  large: 'pk-btn h-12 px-5 text-lg',
  normal: 'pk-btn h-11 px-4 text-base',
  small: 'pk-btn h-8 px-3 text-sm',
};

function variantClass(type: ButtonType, fill: ButtonFill): string {
  if (fill === 'none') {
    if (type === 'warning') return 'text-portal-warning';
    if (type === 'primary') return 'text-portal-primary';
    return 'text-gray-800';
  }
  if (fill === 'outline') {
    const tone =
      type === 'warning' ? 'border-portal-warning text-portal-warning' : type === 'primary' ? 'border-portal-primary text-portal-primary' : 'border-gray-300 text-gray-800';
    return `border bg-transparent active:opacity-70 ${tone}`;
  }
  const tone = type === 'warning' ? 'bg-portal-warning text-white' : type === 'primary' ? 'bg-portal-primary text-white' : 'bg-gray-100 text-gray-800';
  return `active:opacity-80 ${tone}`;
}

export function Button(props: ButtonProps) {
  const { children, size = 'normal', block, type = 'primary', fill = 'solid', loading, disabled, openType, hoverClass, className, style, onClick } = props;

  if (openType) {
    return (
      <TaroButton
        openType={openType as ComponentProps<typeof TaroButton>['openType']}
        hoverClass={hoverClass ?? 'none'}
        className={`m-0 border-0 bg-transparent p-0 after:hidden ${className ?? ''}`}
        style={style}
        onClick={onClick}
      >
        {children}
      </TaroButton>
    );
  }

  const state = disabled || loading;
  const classes = [
    SIZE_CLASS[size],
    variantClass(type, fill),
    // block 三件套：w-full 独立占满；flex 行内两联按钮靠 flex-1 等分（w-full 单独
    // 用会按内容比例收缩）；flex-col 容器里无剩余空间时 grow 不生效，安全
    block ? 'flex w-full flex-1' : 'inline-flex',
    // 按钮文字不换行：不加 nowrap 长文案折两行撑破 48px 高度
    'box-border items-center justify-center whitespace-nowrap font-medium',
    disabled ? 'opacity-60' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <View
      className={classes}
      style={style}
      onClick={(event) => {
        if (state) return;
        onClick?.(event);
      }}
    >
      {loading ? <View className='pk-spinner mr-1.5' /> : null}
      {children}
    </View>
  );
}
