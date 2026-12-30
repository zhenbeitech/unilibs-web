import { Text, View } from 'virtual:taro/components';
import { Button } from './button';
import { useOverlayTransition } from '@zhenbei/unilibs-portal-kit';
import type { ReactNode } from 'react';

/**
 * 自研对话框：遮罩 + 居中卡。当前消费面只有
 * 「标题 + 内容 + 确认（可隐藏取消）」确认框形态，API 按该用法对齐；
 * onCancel 未传时取消即 onClose。遮罩点击同样走 onClose。
 */

export type DialogProps = {
  visible: boolean;
  title?: ReactNode;
  content?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  hideCancelButton?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  onClose?: () => void;
  className?: string;
};

export function Dialog(props: DialogProps) {
  const { visible, title, content, confirmText = '确定', cancelText = '取消', hideCancelButton, onConfirm, onCancel, onClose, className } = props;
  const { mounted, shown } = useOverlayTransition(visible);
  if (!mounted) return null;

  return (
    <View className='fixed inset-0 z-[90]'>
      <View className={`absolute inset-0 bg-black/50 transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`} catchMove onClick={() => onClose?.()} />
      <View
        catchMove
        className={`absolute inset-0 flex items-center justify-center p-8 transition-all duration-200 ${shown ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}
        onClick={() => onClose?.()}
      >
        <View
          className={`w-full max-w-[18.75rem] bg-portal-card p-5 text-center ${className ?? ''}`}
          style={{ borderRadius: 'var(--portal-sheet-radius, 1rem)' }}
          onClick={(event) => event.stopPropagation()}
        >
          {title ? <Text className='block text-base font-semibold text-gray-900'>{title}</Text> : null}
          {content ? <Text className='mt-2 block text-sm leading-relaxed text-gray-500'>{content}</Text> : null}
          <View className='mt-5 flex gap-3'>
            {hideCancelButton ? null : (
              <Button
                block
                fill='outline'
                type='primary'
                className='flex-1'
                onClick={() => {
                  if (onCancel) onCancel();
                  else onClose?.();
                }}
              >
                {cancelText}
              </Button>
            )}
            <Button block type='primary' className='flex-1' onClick={() => onConfirm?.()}>
              {confirmText}
            </Button>
          </View>
        </View>
      </View>
    </View>
  );
}
