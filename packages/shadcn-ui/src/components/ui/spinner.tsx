import { cn } from '../../lib/utils';
import { LoadingIcon } from '@zhenbei/unilibs-icons';

export interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
  decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'size-3.5',
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-7',
};

function Spinner({ size = 'md', className, label, decorative = false }: SpinnerProps) {
  return (
    <span
      data-slot='spinner'
      role={decorative ? undefined : 'status'}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : (label ?? '加载中')}
      className={cn('inline-flex items-center gap-2 text-muted-foreground', className)}
    >
      <LoadingIcon className={cn('animate-spin', SIZE_CLASSES[size])} />
      {label ? <span className='text-sm'>{label}</span> : null}
    </span>
  );
}

export { Spinner };
