import { View } from 'virtual:taro/components';
import { useOverlayTransition } from '@zhenbei/unilibs-portal-kit';
import type { CSSProperties, ReactNode } from 'react';

/**
 * 自研弹层：遮罩 + 底部抽屉/居中卡两形态。进出场走 CSS 过渡
 * （transform/opacity，weapp 渲染层原生支持）；catchMove 阻止
 * weapp 触摸穿透滚动。遮罩点击触发 onClose——强制交互门这类场景
 * 不传 onClose 即不可关闭。safe-area 由调用方内容自理。
 * 圆角走 --portal-sheet-radius（round 时），随主题换形态。
 */

export type PopupPosition = 'bottom' | 'center';

export type PopupProps = {
  visible: boolean;
  onClose?: () => void;
  position?: PopupPosition;
  round?: boolean;
  closeOnMask?: boolean;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export function Popup(props: PopupProps) {
  const { visible, onClose, position = 'bottom', round, closeOnMask = true, zIndex, className, style, children } = props;
  const { mounted, shown } = useOverlayTransition(visible);
  if (!mounted) return null;

  return (
    <View className='fixed inset-0 z-[90]' style={zIndex ? { zIndex } : undefined}>
      <View
        className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`}
        catchMove
        onClick={() => {
          if (closeOnMask) onClose?.();
        }}
      />
      {position === 'bottom' ? (
        <View
          catchMove
          className={`absolute bottom-0 left-0 right-0 bg-portal-card transition-transform duration-300 ease-out ${
            shown ? 'translate-y-0' : 'translate-y-full'
          } ${className ?? ''}`}
          style={round ? { ...style, borderRadius: 'var(--portal-sheet-radius, 1rem) var(--portal-sheet-radius, 1rem) 0 0' } : style}
        >
          {children}
        </View>
      ) : (
        <View
          catchMove
          className={`absolute inset-0 flex items-center justify-center p-6 transition-opacity duration-200 ${shown ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          onClick={() => {
            if (closeOnMask) onClose?.();
          }}
        >
          <View
            className={`w-full max-w-[20rem] bg-portal-card ${className ?? ''}`}
            style={round ? { ...style, borderRadius: 'var(--portal-sheet-radius, 1rem)' } : style}
            onClick={(event) => event.stopPropagation()}
          >
            {children}
          </View>
        </View>
      )}
    </View>
  );
}
