import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@zhenbei/unilibs-shadcn-ui';
import type { ShadcnThemeContextValue } from '../themes';
import { AppearanceControls } from './appearance-controls';

export interface SettingsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: ShadcnThemeContextValue;
  title?: string;
  description?: string;
  onOpenWorkbench?: () => void;
}

export function SettingsDrawer({
  open,
  onOpenChange,
  theme,
  title = '外观与布局设置',
  description = '实时调整主题包、壳层布局与界面质感',
  onOpenWorkbench,
}: SettingsDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' size='md' data-slot='settings-drawer' className='flex flex-col gap-0 p-0'>
        <SheetHeader className='shrink-0 border-b border-border px-5 py-4'>
          <SheetTitle className='text-base font-medium'>{title}</SheetTitle>
          <SheetDescription className='text-xs'>{description}</SheetDescription>
        </SheetHeader>
        <div className='min-h-0 flex-1 overflow-y-auto px-5 py-5'>
          <AppearanceControls theme={theme} compact />
        </div>
        <SheetFooter className='shrink-0 flex-row items-center justify-between gap-2 border-t border-border bg-muted/20 px-5 py-3.5'>
          <Button type='button' variant='outline' size='sm' onClick={theme.resetSettings}>
            恢复默认
          </Button>
          {onOpenWorkbench ? (
            <Button
              type='button'
              variant='default'
              size='sm'
              onClick={() => {
                onOpenChange(false);
                onOpenWorkbench();
              }}
            >
              打开主题工作台
            </Button>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
