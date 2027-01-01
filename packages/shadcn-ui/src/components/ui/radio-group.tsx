import * as React from 'react';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { cn } from '../../lib/utils';

export interface RadioGroupProps extends Omit<RadioGroupPrimitive.Props, 'onValueChange'> {
  onValueChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
}

function RadioGroup({ className, onValueChange, orientation = 'vertical', ...props }: RadioGroupProps) {
  return (
    <RadioGroupPrimitive
      data-slot='radio-group'
      className={cn('flex gap-2.5', orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap items-center', className)}
      onValueChange={(nextValue) => {
        if (typeof nextValue === 'string') {
          onValueChange?.(nextValue);
        }
      }}
      {...props}
    />
  );
}

export interface RadioGroupItemProps extends Omit<RadioPrimitive.Root.Props, 'children'> {
  children?: React.ReactNode;
}

function RadioGroupItem({ className, children, ...props }: RadioGroupItemProps) {
  return (
    <label data-slot='radio-group-item' className={cn('inline-flex cursor-pointer items-center gap-2 text-sm select-none', className)}>
      <RadioPrimitive.Root
        className='flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-transparent transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-checked:border-primary'
        {...props}
      >
        <RadioPrimitive.Indicator className='size-2 rounded-full bg-primary' />
      </RadioPrimitive.Root>
      {children ? <span>{children}</span> : null}
    </label>
  );
}

export { RadioGroup, RadioGroupItem };
