import { cn } from '@zhenbei/unilibs-shadcn-ui';

export interface LogoProps {
  type?: 'full' | 'simple';
  theme?: 'light' | 'dark';
  brandName?: string;
  className?: string;
}

export function Logo({ type = 'full', brandName = 'UIAM', className }: LogoProps) {
  const symbol = (
    <g>
      <path
        d='M6 6 V16 C6 21.5 10.5 26 16 26 C21.5 26 26 21.5 26 16 V6'
        fill='none'
        stroke='var(--primary, #3ecf8e)'
        strokeWidth='5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx='26' cy='6' r='3' fill='var(--primary, #3ecf8e)' />
    </g>
  );

  if (type === 'simple') {
    return (
      <svg
        width='28'
        height='28'
        viewBox='0 0 32 32'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className={cn('block shrink-0', className)}
        aria-label={brandName}
      >
        {symbol}
      </svg>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg
        width='26'
        height='26'
        viewBox='0 0 32 32'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='block shrink-0'
        aria-hidden='true'
      >
        {symbol}
      </svg>
      <span className='text-base font-semibold tracking-tight text-foreground'>{brandName}</span>
    </span>
  );
}

export function LogoLoading({ size = 56, className }: { size?: number; theme?: 'light' | 'dark'; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-4', className)}>
      <svg
        width={size}
        height={size}
        viewBox='0 0 32 32'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='block animate-pulse'
        aria-label='加载中'
      >
        <path
          d='M6 6 V16 C6 21.5 10.5 26 16 26 C21.5 26 26 21.5 26 16 V6'
          fill='none'
          stroke='var(--primary, #3ecf8e)'
          strokeWidth='3.5'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
        <circle cx='26' cy='6' r='3' fill='var(--primary, #3ecf8e)' />
      </svg>
    </div>
  );
}
