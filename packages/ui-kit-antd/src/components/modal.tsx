import { Modal as AntModal } from 'antd';
import { useState } from 'react';
import type { ModalProps as AntModalProps } from 'antd';
import type { ReactNode } from 'react';

/**
 * 通用模态框组件
 * 对 Ant Design Modal 的轻封装，仅统一默认文案和 Hook 返回结构。
 */
export interface ModalProps extends Omit<AntModalProps, 'title'> {
  title: ReactNode;
  children: ReactNode;
  onOk?: () => void;
  onCancel?: () => void;
  okText?: string;
  cancelText?: string;
  width?: number;
  confirmLoading?: boolean;
}

export function Modal({
  title,
  children,
  onOk,
  onCancel,
  okText = '确定',
  cancelText = '取消',
  width = 600,
  confirmLoading = false,
  ...restProps
}: ModalProps) {
  return (
    <AntModal
      title={title}
      onOk={onOk}
      onCancel={onCancel}
      okText={okText}
      cancelText={cancelText}
      width={width}
      confirmLoading={confirmLoading}
      {...restProps}
    >
      {children}
    </AntModal>
  );
}

/**
 * Hook: 控制模态框显示/隐藏
 * 同时兼容 open / visible 两种历史字段，避免旧调用点立刻改造。
 */
export function useModal(defaultOpen = false) {
  const [open, setOpen] = useState(defaultOpen);
  const [confirmLoading, setConfirmLoading] = useState(false);

  return {
    open,
    visible: open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    setOpen,
    confirmLoading,
    setConfirmLoading,
  };
}
