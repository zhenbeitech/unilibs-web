/**
 * 搜索栏组件
 *
 * @description
 * 标准化的搜索栏组件，支持动态字段渲染
 *
 * @features
 * - 动态字段渲染（输入框、选择器、日期范围等）
 * - 搜索和重置按钮
 * - 折叠/展开功能
 * - 响应式布局
 *
 * @example
 * ```tsx
 * const searchFields: SearchField[] = [
 *   { name: 'keyword', label: '用户名', type: 'input', placeholder: '请输入用户名' },
 *   { name: 'status', label: '状态', type: 'select', options: [...] },
 *   { name: 'dateRange', label: '创建时间', type: 'dateRange' },
 * ];
 *
 * <SearchBar fields={searchFields} onSearch={(values) => console.log(values)} />
 * ```
 */

import { Button, Col, DatePicker, Form, Input, Row, Select } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { FormInstance } from 'antd';
import type { ReactNode } from 'react';

export interface SearchProps {
  onSearch?: (values: Record<string, unknown>) => void;
  onReset?: () => void;
}

export type SearchFormValues = Record<string, {} | undefined>;

/**
 * 搜索字段类型
 */
export type SearchFieldType = 'input' | 'select' | 'date' | 'dateRange' | 'number' | 'textarea';

/**
 * 搜索字段配置
 */
export interface SearchField {
  /**
   * 字段名称
   */
  name: string;

  /**
   * 字段标签
   */
  label: string;

  /**
   * 字段类型
   */
  type?: SearchFieldType;

  /**
   * 占位符
   */
  placeholder?: string;

  /**
   * 默认值
   */
  defaultValue?: unknown;

  /**
   * 选择器选项（type='select' 时使用）
   */
  options?: Array<{ label: string; value: string | number | boolean }>;

  /**
   * 是否必填
   */
  required?: boolean;

  /**
   * 规则验证
   */
  rules?: Array<Record<string, unknown>>;

  /**
   * 渲染函数（自定义渲染）
   */
  render?: (form: FormInstance) => ReactNode;

  /**
   * 是否显示
   */
  visible?: boolean;

  /**
   * 占据的栅格数（24栅格系统）
   */
  span?: number;
}

/**
 * 搜索栏属性
 */
export interface SearchBarProps extends Omit<SearchProps, 'onSearch'> {
  /**
   * 搜索字段配置
   */
  fields: Array<SearchField>;

  /**
   * 搜索回调
   */
  onSearch?: (values: SearchFormValues) => void;

  /**
   * 搜索按钮文本
   */
  searchButtonText?: string;

  /**
   * 重置按钮文本
   */
  resetButtonText?: string;

  /**
   * 是否显示重置按钮
   */
  showReset?: boolean;

  /**
   * 是否自动搜索（值变化时自动触发）
   */
  autoSearch?: boolean;

  /**
   * 折叠/展开功能
   */
  collapsible?: boolean;

  /**
   * 默认折叠
   */
  defaultCollapsed?: boolean;

  /**
   * 初始值
   */
  initialValues?: SearchFormValues;

  /**
   * 栅格数量（每行显示的字段数）
   */
  columns?: number;
}

/**
 * 搜索栏组件
 */
export function SearchBar({
  fields,
  searchButtonText = '搜索',
  resetButtonText = '重置',
  showReset = true,
  autoSearch = false,
  collapsible = false,
  defaultCollapsed = false,
  initialValues,
  columns = 3,
  onSearch,
  onReset,
}: SearchBarProps) {
  const [form] = Form.useForm<SearchFormValues>();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  // 过滤可见字段
  const visibleFields = fields.filter((field) => field.visible !== false);

  // 计算每行的字段数
  const fieldSpan = Math.floor(24 / (columns || 3));

  /**
   * 执行搜索
   */
  const handleSearch = () => {
    const values = form.getFieldsValue();
    onSearch?.(values);
  };

  /**
   * 重置搜索
   */
  const handleReset = () => {
    form.resetFields();
    form.setFieldsValue(initialValues || {});
    onReset?.();
  };

  /**
   * 渲染字段
   */
  const renderField = (field: SearchField) => {
    // 自定义渲染
    if (field.render) {
      return field.render(form);
    }

    // 默认渲染
    switch (field.type) {
      case 'input':
        return (
          <Input
            placeholder={field.placeholder}
            allowClear
            onPressEnter={autoSearch ? handleSearch : undefined}
          />
        );

      case 'select':
        return (
          <Select
            placeholder={field.placeholder}
            options={field.options}
            allowClear
            showSearch
            optionFilterProp="label"
          />
        );

      case 'date':
        return <DatePicker style={{ width: '100%' }} />;

      case 'dateRange':
        return <DatePicker.RangePicker style={{ width: '100%' }} />;

      case 'number':
        return <Input type="number" placeholder={field.placeholder} />;

      case 'textarea':
        return <Input.TextArea placeholder={field.placeholder} rows={1} />;

      default:
        return (
          <Input
            placeholder={field.placeholder}
            allowClear
            onPressEnter={autoSearch ? handleSearch : undefined}
          />
        );
    }
  };

  /**
   * 渲染搜索字段
   */
  const renderFields = (): ReactNode => {
    const displayFields = collapsed ? visibleFields.slice(0, 3) : visibleFields;

    return (
      <Row gutter={16}>
        {displayFields.map((field) => (
          <Col key={field.name} span={field.span || fieldSpan}>
            <Form.Item
              name={field.name}
              label={field.label}
              initialValue={field.defaultValue}
              rules={field.rules}
            >
              {renderField(field)}
            </Form.Item>
          </Col>
        ))}
      </Row>
    );
  };

  return (
    <div className="mb-4 rounded-lg border border-border bg-background p-4">
      <Form
        form={form}
        initialValues={initialValues}
        onFinish={handleSearch}
        onValuesChange={() => {
          if (autoSearch) {
            handleSearch();
          }
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm font-medium">搜索条件</span>

          <div className="flex gap-2">
            <Button icon={<SearchOutlined />} type="primary" htmlType="submit">
              {searchButtonText}
            </Button>

            {showReset && (
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                {resetButtonText}
              </Button>
            )}

            {collapsible && visibleFields.length > 3 && (
              <Button
                type="link"
                onClick={() => setCollapsed(!collapsed)}
              >
                {collapsed ? '展开' : '收起'}
              </Button>
            )}
          </div>
        </div>

        {renderFields()}
      </Form>
    </div>
  );
}

/**
 * 简易搜索栏组件
 */
export interface SimpleSearchBarProps {
  /**
   * 搜索提示
   */
  placeholder?: string;

  /**
   * 搜索回调
   */
  onSearch: (value: string) => void;

  /**
   * 是否显示重置按钮
   */
  showReset?: boolean;

  /**
   * 额外操作按钮
   */
  extra?: ReactNode;

  /**
   * 样式类名
   */
  className?: string;
}

/**
 * 简易搜索栏
 */
export function SimpleSearchBar({
  placeholder = '请输入搜索内容...',
  onSearch,
  showReset = true,
  extra,
  className,
}: SimpleSearchBarProps) {
  const [value, setValue] = useState('');

  const handleSearch = () => {
    onSearch(value);
  };

  const handleReset = () => {
    setValue('');
    onSearch('');
  };

  return (
    <div className={`flex items-center gap-2 ${className || ''}`}>
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onPressEnter={handleSearch}
        allowClear
        style={{ width: extra ? 300 : 200 }}
      />

      <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
        搜索
      </Button>

      {showReset && value && (
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          重置
        </Button>
      )}

      {extra}
    </div>
  );
}

export default SearchBar;
