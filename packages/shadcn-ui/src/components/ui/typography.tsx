import * as React from 'react';
import { cn } from '../../lib/utils';
import { CheckIcon, CopyIcon } from '@zhenbei/unilibs-icons';

export interface CopyableTextProps {
  value: string;
  display?: React.ReactNode;
  mono?: boolean;
  className?: string;
}

function CopyableText({ value, display, mono = true, className }: CopyableTextProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  };

  return (
    <span
      data-slot='copyable-text'
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-[4px] border border-border/70 bg-muted/50 px-1.5 py-0.5 text-[11.5px] leading-tight text-foreground/90',
        mono && 'font-mono',
        className,
      )}
    >
      <span className='truncate'>{display ?? value}</span>
      <button
        type='button'
        aria-label={copied ? '已复制' : '复制'}
        onClick={() => void handleCopy()}
        className='inline-flex shrink-0 text-muted-foreground hover:text-foreground'
      >
        {copied ? <CheckIcon className='size-3 text-success' /> : <CopyIcon className='size-3' />}
      </button>
    </span>
  );
}

export interface TypographyTextProps extends React.ComponentProps<'span'> {
  tone?: 'default' | 'muted' | 'destructive' | 'success' | 'warning';
  code?: boolean;
}

const TONE_CLASSES: Record<NonNullable<TypographyTextProps['tone']>, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
  success: 'text-success',
  warning: 'text-warning',
};

function TypographyText({ tone = 'default', code = false, className, ...props }: TypographyTextProps) {
  if (code) {
    return (
      <code
        data-slot='typography-code'
        className={cn('rounded-[4px] border border-border/70 bg-muted/50 px-1.5 py-0.5 font-mono text-[11.5px] leading-tight text-foreground/90', TONE_CLASSES[tone], className)}
        {...props}
      />
    );
  }
  return <span data-slot='typography-text' className={cn(TONE_CLASSES[tone], className)} {...props} />;
}

export { CopyableText, TypographyText };
