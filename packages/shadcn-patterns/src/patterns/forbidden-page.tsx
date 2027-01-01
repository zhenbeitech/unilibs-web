import type * as React from 'react';
import { Button, ResultState } from '@zhenbei/unilibs-shadcn-ui';

export interface ForbiddenPageProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  onBackHome?: () => void;
  backHomeText?: string;
  extra?: React.ReactNode;
}

export function ForbiddenPage({
  title = '403 — 无权限访问',
  description = '抱歉，您没有权限访问当前页面。',
  onBackHome,
  backHomeText = '返回首页',
  extra,
}: ForbiddenPageProps) {
  return (
    <div data-slot='forbidden-page' className='flex min-h-[60vh] items-center justify-center p-6'>
      <ResultState
        status='403'
        title={title}
        subTitle={description}
        extra={
          extra ??
          (onBackHome ? (
            <Button type='button' variant='default' size='sm' onClick={onBackHome}>
              {backHomeText}
            </Button>
          ) : null)
        }
      />
    </div>
  );
}
