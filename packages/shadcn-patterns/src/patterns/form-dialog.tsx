import type * as React from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  cn,
} from '@zhenbei/unilibs-shadcn-ui';

export interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  submitText?: string;
  cancelText?: string;
  submitting?: boolean;
  submitDisabled?: boolean;
  destructive?: boolean;
  hideFooter?: boolean;
  onSubmit?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitText = '确定',
  cancelText = '取消',
  submitting = false,
  submitDisabled = false,
  destructive = false,
  hideFooter = false,
  onSubmit,
  footer,
  children,
  className,
}: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-slot='form-dialog' className={cn('sm:max-w-lg', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <div className='py-1'>{children}</div>
        {!hideFooter ? (
          <DialogFooter>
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
                    variant={destructive ? 'destructive' : 'default'}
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
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
