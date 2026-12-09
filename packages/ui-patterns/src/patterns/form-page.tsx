/**
 * 表单页面模式组件
 *
 * @description
 * 标准化表单页面，集成表单壳层、验证、提交和重置
 *
 * @features
 * - 统一的表单布局
 * - 自动表单验证
 * - 提交和重置按钮
 * - 加载状态管理
 * - 错误处理
 *
 * @example
 * ```tsx
 * function CreateUserPage() {
 *   const handleSubmit = async (values: CreateUserRequest) => {
 *     await createUser(values);
 *     notification.success({ message: '创建成功' });
 *   };
 *
 *   return (
 *     <FormPage
 *       title="创建用户"
 *       onSubmit={handleSubmit}
 *       fields={[
 *         { name: 'username', label: '用户名', type: 'input', rules: [{ required: true }] },
 *         { name: 'email', label: '邮箱', type: 'input', rules: [{ type: 'email' }] },
 *         { name: 'status', label: '状态', type: 'select', options: [...] },
 *       ]}
 *     />
 *   );
 * }
 * ```
 */

import { App, Button, Card, Form, Space } from 'antd';
import { ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import { useCallback, useState } from 'react';
import type { FormInstance, FormProps } from 'antd';
import type { ReactNode } from 'react';
import type { SearchField } from './search-bar';

/**
 * 表单字段类型（扩展 SearchField）
 */
export interface FormField extends SearchField {
  /**
   * 是否禁用
   */
  disabled?: boolean;

  /**
   * 是否只读
   */
  readOnly?: boolean;

  /**
   * 是否隐藏
   */
  hidden?: boolean;

  /**
   * 字段提示信息
   */
  extra?: string;

  /**
   * 字段依赖（动态显示/隐藏）
   */
  dependencies?: Array<string>;

  /**
   * 条件渲染函数
   */
  condition?: (form: FormInstance) => boolean;
}

/**
 * 表单页面属性
 */
export interface FormPageProps extends Omit<FormProps, 'form' | 'onFinish' | 'onError'> {
  /**
   * 页面标题
   */
  title?: string;

  /**
   * 表单字段配置
   */
  fields: Array<FormField>;

  /**
   * 提交回调
   */
  onSubmit: (values: Record<string, any>) => Promise<void> | void;

  /**
   * 初始值
   */
  initialValues?: Record<string, any>;

  /**
   * 提交按钮文本
   */
  submitButtonText?: string;

  /**
   * 重置按钮文本
   */
  resetButtonText?: string;

  /**
   * 是否显示重置按钮
   */
  showReset?: boolean;

  /**
   * 是否正在加载
   */
  loading?: boolean;

  /**
   * 提交成功消息
   */
  successMessage?: string;

  /**
   * 提交失败消息
   */
  errorMessage?: string;

  /**
   * 提交成功后的回调
   */
  onSuccess?: () => void;

  /**
   * 提交失败后的回调
   */
  onError?: (error: Error) => void;

  /**
   * 额外操作按钮（表单底部）
   */
  extra?: ReactNode;

  /**
   * 表单布局（horizontal | vertical | inline）
   */
  layout?: 'horizontal' | 'vertical' | 'inline';

  /**
   * 标签宽度（horizontal 布局时使用）
   */
  labelCol?: { span: number };

  /**
   * 字段包装器宽度（24 栅格系统）
   */
  wrapperCol?: { span: number };

  /**
   * 字段占据的栅格数（24 栅格系统）
   */
  fieldSpan?: number;
}

/**
 * 表单页面组件
 */
export function FormPage({
  title,
  fields,
  onSubmit,
  initialValues,
  submitButtonText = '提交',
  resetButtonText = '重置',
  showReset = true,
  loading: externalLoading = false,
  successMessage = '操作成功',
  errorMessage = '操作失败',
  onSuccess,
  onError,
  extra,
  layout = 'vertical',
  labelCol = { span: 6 },
  wrapperCol = { span: 18 },
  fieldSpan = 24,
  ...formProps
}: FormPageProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  /**
   * 处理表单提交
   */
  const handleSubmit = useCallback(
    async (values: Record<string, any>) => {
      try {
        setLoading(true);
        await onSubmit(values);
        message.success(successMessage);
        onSuccess?.();
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        message.error(err.message || errorMessage);
        onError?.(err);
      } finally {
        setLoading(false);
      }
    },
    [onSubmit, successMessage, errorMessage, onSuccess, onError]
  );

  /**
   * 重置表单
   */
  const handleReset = useCallback(() => {
    form.resetFields();
    form.setFieldsValue(initialValues || {});
  }, [form, initialValues]);

  /**
   * 渲染字段
   */
  const renderField = (field: FormField) => {
    // 条件渲染
    if (field.condition && !field.condition(form)) {
      return null;
    }

    // 隐藏字段
    if (field.hidden) {
      return (
        <Form.Item
          key={field.name}
          name={field.name}
          initialValue={field.defaultValue}
          hidden
        >
          <input type="hidden" />
        </Form.Item>
      );
    }

    // 自定义渲染
    if (field.render) {
      return (
        <Form.Item
          key={field.name}
          name={field.name}
          label={field.label}
          initialValue={field.defaultValue}
          rules={field.rules}
          extra={field.extra}
          dependencies={field.dependencies}
        >
          {field.render(form)}
        </Form.Item>
      );
    }

    // 默认渲染（复用 SearchBar 的 renderField 逻辑）
    let inputElement: ReactNode;

    switch (field.type) {
      case 'input':
        inputElement = (
          <input
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly={field.readOnly}
          />
        );
        break;

      case 'select':
        inputElement = (
          <select
            disabled={field.disabled}
          >
            {field.placeholder && (
              <option value="" disabled>{field.placeholder}</option>
            )}
            {field.options?.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
        );
        break;

      case 'textarea':
        inputElement = (
          <textarea
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly={field.readOnly}
            rows={4}
          />
        );
        break;

      case 'number':
        inputElement = (
          <input
            type="number"
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly={field.readOnly}
          />
        );
        break;

      default:
        inputElement = (
          <input
            type="text"
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly={field.readOnly}
          />
        );
    }

    return (
      <Form.Item
        key={field.name}
        name={field.name}
        label={field.label}
        initialValue={field.defaultValue}
        rules={field.rules}
        extra={field.extra}
        dependencies={field.dependencies}
      >
        {inputElement}
      </Form.Item>
    );
  };

  return (
    <div className="max-w-4xl">
      {title && (
        <div className="mb-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
        </div>
      )}

      <Card>
        <Form
          form={form}
          layout={layout}
          labelCol={labelCol}
          wrapperCol={wrapperCol}
          initialValues={initialValues}
          onFinish={handleSubmit}
          {...formProps}
        >
          <div className="grid grid-cols-1 gap-4">
            {fields.map((field) => (
              <div key={field.name} style={{ gridColumn: `span ${fieldSpan || 24} / 24` }}>
                {renderField(field)}
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-end gap-2 border-t pt-4">
            <Space>
              {showReset && (
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleReset}
                  disabled={loading || externalLoading}
                >
                  {resetButtonText}
                </Button>
              )}

              {extra}

              <Button
                type="primary"
                icon={<SaveOutlined />}
                htmlType="submit"
                loading={loading || externalLoading}
              >
                {submitButtonText}
              </Button>
            </Space>
          </div>
        </Form>
      </Card>
    </div>
  );
}

/**
 * 表单动作组件
 */
export interface FormActionsProps {
  /**
   * 操作按钮列表
   */
  actions: Array<React.ReactNode>;

  /**
   * 对齐方式
   */
  align?: 'left' | 'center' | 'right';
}

/**
 * 表单动作组件
 */
export function FormActions({ actions, align = 'right' }: FormActionsProps) {
  const alignClass = {
    left: 'justify-start',
    center: 'justify-center',
    right: 'justify-end',
  }[align];

  return (
    <div className={`flex ${alignClass} gap-2 border-t pt-4`}>
      {actions.map((action, index) => (
        <div key={index}>{action}</div>
      ))}
    </div>
  );
}

export default FormPage;
