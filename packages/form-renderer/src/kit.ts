/**
 * 表单引擎平台原语套件（kit，同页面引擎哲学）：渲染语义（布局/逻辑/校验/值管理）
 * 的单一事实源在本包，各端以薄壳 kit 供件——user 用 Taro 原语，console 用 DOM 原语。
 * 原语面刻意收窄到 5 个：View/Text（布局语义与 dvml kit 同形）+ 3 个表单输入原语。
 * 选择类（radio/checkbox/dropdown）统一渲染为行选择列表（tap + ✓），不占原语面。
 */
import type { CSSProperties, ReactNode } from 'react';

export interface FormViewProps {
  style?: CSSProperties;
  onClick?: () => void;
  children?: ReactNode;
}

export interface FormTextProps {
  style?: CSSProperties;
  onClick?: () => void;
  children?: ReactNode;
}

export interface FormTextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** number 时键盘/输入过滤走数值 */
  type?: 'text' | 'number';
  maxLength?: number;
}

export interface FormMultilineInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
}

export interface FormDateFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * PickFile 选中项（V2 file-upload）：name 必带。
 * - blob：平台文件对象（H5 File / weapp tempFilePath 等），仅透传给上传回调，渲染器不解析；
 * - url：kit 侧已上传的存储地址（如 user 端 kit 选完即传）——在场时渲染器跳过上传回调直接入值。
 */
export interface FormPickedFile {
  name: string;
  blob?: unknown;
  url?: string;
}

export interface FormKit {
  View: (props: FormViewProps) => ReactNode;
  Text: (props: FormTextProps) => ReactNode;
  TextInput: (props: FormTextInputProps) => ReactNode;
  MultilineInput: (props: FormMultilineInputProps) => ReactNode;
  DateField: (props: FormDateFieldProps) => ReactNode;
  /**
   * 可选上传原语（V2 file-upload）：按 accept mime/扩展名白名单选文件。
   * 可选 = 旧 kit 兼容：未提供时 file-upload 退化为值只读展示 + 提示。
   */
  PickFile?: (accept: Array<string>) => Promise<Array<FormPickedFile>>;
}
