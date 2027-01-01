import { NumberField as NumberFieldPrimitive } from '@base-ui/react/number-field';
import { cn } from '../../lib/utils';
import { AddIcon, StableIcon } from '@zhenbei/unilibs-icons';

export interface NumberFieldProps extends Omit<NumberFieldPrimitive.Root.Props, 'onValueChange'> {
  onValueChange?: (value: number | null) => void;
  placeholder?: string;
  'aria-label'?: string;
}

function NumberField({ className, onValueChange, placeholder, 'aria-label': ariaLabel, ...props }: NumberFieldProps) {
  return (
    <NumberFieldPrimitive.Root
      data-slot='number-field'
      className={cn('inline-flex w-full', className)}
      onValueChange={(nextValue) => onValueChange?.(nextValue)}
      {...props}
    >
      <NumberFieldPrimitive.Group className='flex h-8 w-full items-center overflow-hidden rounded-lg border border-input bg-transparent focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30'>
        <NumberFieldPrimitive.Decrement
          aria-label='减少'
          className='inline-flex h-full w-7 shrink-0 items-center justify-center border-r border-input text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40'
        >
          <StableIcon className='size-3.5' />
        </NumberFieldPrimitive.Decrement>
        <NumberFieldPrimitive.Input
          aria-label={ariaLabel}
          placeholder={placeholder}
          className='h-full min-w-0 flex-1 bg-transparent px-2 text-center text-sm tabular-nums outline-none'
        />
        <NumberFieldPrimitive.Increment
          aria-label='增加'
          className='inline-flex h-full w-7 shrink-0 items-center justify-center border-l border-input text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40'
        >
          <AddIcon className='size-3.5' />
        </NumberFieldPrimitive.Increment>
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  );
}

export { NumberField };
