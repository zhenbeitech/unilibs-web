import { Text, View } from 'virtual:taro/components';
import type { ReactNode } from 'react';

/**
 * 自研复选框：整行可点，勾选态品牌色实底 + 白勾。
 * onChange 回传下一状态（受控）。
 */

export type CheckboxProps = {
  checked?: boolean;
  label?: ReactNode;
  disabled?: boolean;
  className?: string;
  onChange?: (next: boolean) => void;
};

export function Checkbox(props: CheckboxProps) {
  const { checked, label, disabled, className, onChange } = props;
  return (
    <View
      className={`flex items-center gap-2 ${disabled ? 'opacity-50' : 'active:opacity-80'} ${className ?? ''}`}
      onClick={() => {
        if (disabled) return;
        onChange?.(!checked);
      }}
    >
      <View
        className={`flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded border ${checked ? 'border-portal-primary bg-portal-primary' : 'border-gray-300 bg-portal-card'}`}
      >
        {checked ? <Text className='text-xs leading-none text-white'>✓</Text> : null}
      </View>
      {label ? <Text className='text-sm text-gray-700'>{label}</Text> : null}
    </View>
  );
}
