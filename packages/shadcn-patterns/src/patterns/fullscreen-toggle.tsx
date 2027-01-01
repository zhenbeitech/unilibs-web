import { useCallback, useEffect, useState } from 'react';
import { ExitFullscreenIcon, FullscreenIcon } from '@zhenbei/unilibs-icons';
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@zhenbei/unilibs-shadcn-ui';

export interface FullscreenToggleProps {
  className?: string;
}

export function FullscreenToggle({ className }: FullscreenToggleProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be disallowed in headless/iframe contexts
    }
  }, []);

  const label = isFullscreen ? '退出全屏' : '全屏显示';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={label}
              onClick={() => void toggle()}
              className={className}
            />
          }
        >
          {isFullscreen ? <ExitFullscreenIcon className='size-4' /> : <FullscreenIcon className='size-4' />}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
