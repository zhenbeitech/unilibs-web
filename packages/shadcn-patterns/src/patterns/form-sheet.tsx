import type * as React from 'react';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  cn,
} from '@zhenbei/unilibs-shadcn-ui';

export interface FormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  submitText?: string;
  cancelText?: string;
  submitting?: boolean;
  submitDisabled?: boolean;
  hideFooter?: boolean;
  onSubmit?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  size = 'lg',
  submitText = '保存',
  cancelText = '取消',
  submitting = false,
  submitDisabled = false,
  hideFooter = false,
  onSubmit,
  footer,
  children,
  className,
}: FormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        size={size}
        data-slot='form-sheet'
        className={cn('flex flex-col gap-0 p-0', className)}
      >
        <SheetHeader className='shrink-0 border-b border-border px-6 py-4'>
          <SheetTitle className='text-base font-medium'>{title}</SheetTitle>
          {description ? <SheetDescription className='text-xs'>{description}</SheetDescription> : null}
        </SheetHeader>
        <div className='min-h-0 flex-1 overflow-y-auto px-6 py-5'>{children}</div>
        {!hideFooter ? (
          <SheetFooter className='shrink-0 flex-row items-center justify-end gap-2 border-t border-border bg-muted/20 px-6 py-3.5'>
            {footer ?? (
              <>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={submitting}
                  onClick={() => onOpenChange(false)}
                >
                  {cancelText}
                </Button>
                {onSubmit ? (
                  <Button
                    type='button'
                    variant='default'
                    size='sm'
                    loading={submitting}
                    disabled={submitDisabled}
                    onClick={onSubmit}
                  >
                    {submitText}
                  </Button>
                ) : null}
              </>
            )}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
