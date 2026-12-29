import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { ErrorIcon, InfoIcon, LoadingIcon, SuccessIcon, WarningIcon } from '@zhenbei/unilibs-icons';

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme='system'
      className='toaster group'
      icons={{
        success: <SuccessIcon className='size-4' />,
        info: <InfoIcon className='size-4' />,
        warning: <WarningIcon className='size-4' />,
        error: <ErrorIcon className='size-4' />,
        loading: <LoadingIcon className='size-4 animate-spin' />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
export { toast } from 'sonner';
