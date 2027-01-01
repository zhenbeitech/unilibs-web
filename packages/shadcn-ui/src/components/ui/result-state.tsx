import * as React from 'react';
import { cn } from '../../lib/utils';
import { ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from '@zhenbei/unilibs-icons';

export interface ResultStateProps {
  status?: 'success' | 'error' | 'warning' | 'info' | '403' | '404' | '500';
  icon?: React.ReactNode;
  title: React.ReactNode;
  subTitle?: React.ReactNode;
  extra?: React.ReactNode;
  className?: string;
}

function renderStatusIcon(status: NonNullable<ResultStateProps['status']>) {
  switch (status) {
    case 'success':
      return <SuccessIcon className='size-10 text-success' />;
    case 'warning':
    case '403':
      return <WarningIcon className='size-10 text-warning' />;
    case 'error':
    case '500':
      return <ErrorIcon className='size-10 text-destructive' />;
    default:
      return <InfoIcon className='size-10 text-muted-foreground' />;
  }
}

function ResultState({ status = 'info', icon, title, subTitle, extra, className }: ResultStateProps) {
  return (
    <div data-slot='result-state' data-status={status} className={cn('flex flex-col items-center justify-center gap-3 py-16 text-center', className)}>
      <div>{icon ?? renderStatusIcon(status)}</div>
      <h2 className='text-lg font-medium text-foreground'>{title}</h2>
      {subTitle ? <p className='max-w-md text-sm text-muted-foreground'>{subTitle}</p> : null}
      {extra ? <div className='mt-2 flex flex-wrap items-center justify-center gap-2'>{extra}</div> : null}
    </div>
  );
}

export { ResultState };
