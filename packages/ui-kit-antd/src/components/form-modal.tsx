import * as React from 'react';
import { App, Form, Modal } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FormInstance, FormProps, ModalProps } from 'antd';

export type FormModalMode = 'create' | 'edit' | 'view';
export type FormValueTransformer<TFormData, TSubmitData> = (values: TFormData) => TSubmitData;
export type DataLoader<TData> = (id: string) => Promise<TData>;
export type DataSubmitter<TSubmitData> = (data: TSubmitData) => Promise<unknown>;
export type FormFieldValueMapper<TData, TFormData> = (data: TData) => Partial<TFormData>;

/**
 * FormModal 组件属性
 * 定位为 Modal + Form 的统一交互壳层，不承载额外业务编排。
 */
export interface FormModalProps<TFormData = Record<string, unknown>, TSubmitData = TFormData, TData = unknown>
  extends Omit<ModalProps, 'onOk'> {
  title: React.ReactNode;
  open: boolean;
  mode?: FormModalMode;
  entityId?: string | null;
  initialValues?: Partial<TFormData>;
  children: React.ReactNode;
  loadData?: DataLoader<TData>;
  onSubmit: DataSubmitter<TSubmitData>;
  onSuccess?: () => void;
  onCancel: () => void;
  layout?: FormProps['layout'];
  transformValues?: FormValueTransformer<TFormData, TSubmitData>;
  mapFieldsToForm?: FormFieldValueMapper<TData, TFormData>;
  queryKey?: Array<unknown>;
  queryKeysToInvalidate?: Array<Array<unknown>>;
  resetOnSuccess?: boolean;
  resetOnCancel?: boolean;
  okText?: React.ReactNode;
  cancelText?: React.ReactNode;
  form?: FormInstance<TFormData>;
  formProps?: Partial<FormProps<TFormData>>;
}

export function FormModal<TFormData extends Record<string, unknown> = Record<string, unknown>, TSubmitData = TFormData, TData = unknown>({
  title,
  open,
  mode = 'create',
  entityId,
  initialValues,
  children,
  loadData,
  onSubmit,
  onSuccess,
  onCancel,
  layout = 'vertical',
  transformValues,
  mapFieldsToForm,
  queryKey = ['form'],
  queryKeysToInvalidate = [],
  resetOnSuccess = true,
  resetOnCancel = true,
  okText,
  cancelText = '取消',
  form: externalForm,
  formProps = {},
  ...modalProps
}: FormModalProps<TFormData, TSubmitData, TData>) {
  const [internalForm] = Form.useForm<TFormData>();
  const { modal } = App.useApp();
  const form = externalForm ?? internalForm;
  const queryClient = useQueryClient();

  const { data: loadedData, isLoading: isLoadingData } = useQuery<TData | undefined>({
    queryKey: [...queryKey, entityId],
    queryFn: () => {
      if (mode === 'edit' && entityId && loadData) {
        return loadData(entityId);
      }
      return Promise.resolve(undefined);
    },
    enabled: mode === 'edit' && !!entityId && open && !!loadData,
    retry: 1,
  });

  React.useEffect(() => {
    if (loadedData && mapFieldsToForm) {
      form.setFieldsValue(mapFieldsToForm(loadedData) as Parameters<typeof form.setFieldsValue>[0]);
    }
  }, [form, loadedData, mapFieldsToForm]);

  const mutation = useMutation({
    mutationFn: async (values: TFormData) => {
      const submitData = transformValues ? transformValues(values) : (values as unknown as TSubmitData);
      return onSubmit(submitData);
    },
    onSuccess: () => {
      if (resetOnSuccess) {
        form.resetFields();
      }

      queryClient.invalidateQueries({ queryKey });
      queryKeysToInvalidate.forEach((invalidQueryKey) => {
        queryClient.invalidateQueries({ queryKey: invalidQueryKey });
      });
      onSuccess?.();
    },
    onError: (error: Error) => {
      modal.error({
        title: '操作失败',
        content: error.message || '未知错误',
      });
    },
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      mutation.mutate(values);
    } catch (error) {
      console.error('[FormModal] 表单验证失败:', error);
    }
  };

  const handleCancel = () => {
    if (resetOnCancel) {
      form.resetFields();
    }
    onCancel();
  };

  const isViewMode = mode === 'view';
  const defaultOkText = mode === 'create' ? '创建' : mode === 'edit' ? '保存' : '确定';

  return (
    <Modal
      title={title}
      open={open}
      onOk={isViewMode ? undefined : handleOk}
      onCancel={handleCancel}
      confirmLoading={mutation.isPending || isLoadingData}
      okText={okText ?? defaultOkText}
      cancelText={cancelText}
      destroyOnHidden
      okButtonProps={{ disabled: isViewMode }}
      {...modalProps}
    >
      <Form<TFormData>
        form={form}
        layout={layout}
        initialValues={initialValues}
        disabled={isViewMode}
        preserve={false}
        {...formProps}
      >
        {children}
      </Form>
    </Modal>
  );
}

export function FormModalActions({ children }: { children: React.ReactNode }) {
  return <div className="form-modal-actions">{children}</div>;
}

export function useFormModal() {
  const [open, setOpen] = React.useState(false);
  const [entityId, setEntityId] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<FormModalMode>('create');

  return {
    open,
    entityId,
    mode,
    setOpen,
    setEntityId,
    setMode,
    openCreate: () => {
      setMode('create');
      setEntityId(null);
      setOpen(true);
    },
    openEdit: (id: string) => {
      setMode('edit');
      setEntityId(id);
      setOpen(true);
    },
    openView: (id: string) => {
      setMode('view');
      setEntityId(id);
      setOpen(true);
    },
    close: () => {
      setOpen(false);
      setEntityId(null);
    },
  };
}

export default FormModal;
