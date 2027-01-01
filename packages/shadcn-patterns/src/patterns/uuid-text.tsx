import { useState } from 'react';
import { CheckIcon, CopyIcon } from '@zhenbei/unilibs-icons';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from '@zhenbei/unilibs-shadcn-ui';

export interface UuidTextProps {
  value?: string | null;
  prefixLen?: number;
  suffixLen?: number;
  copyable?: boolean;
  className?: string;
}

export function UuidText({
  value,
  prefixLen = 8,
  suffixLen = 4,
  copyable = true,
  className,
}: UuidTextProps) {
  const [copied, setCopied] = useState(false);

  if (!value) {
    return <span className='text-muted-foreground'>-</span>;
  }

  const display =
    value.length > prefixLen + suffixLen + 3
      ? `${value.slice(0, prefixLen)}…${value.slice(-suffixLen)}`
      : value;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              data-slot='uuid-text'
              className={cn(
                'inline-flex items-center gap-1 font-mono text-xs text-muted-foreground',
                className,
              )}
            />
          }
        >
          <span>{display}</span>
          {copyable ? (
            <button
              type='button'
              aria-label='复制 ID'
              onClick={() => void handleCopy()}
              className='inline-flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
            >
              {copied ? <CheckIcon className='size-3 text-primary' /> : <CopyIcon className='size-3' />}
            </button>
          ) : null}
        </TooltipTrigger>
        <TooltipContent>{copied ? '已复制' : value}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
