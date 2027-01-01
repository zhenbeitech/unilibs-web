import * as React from 'react';
import { cn } from '../../lib/utils';
import { ViewIcon } from '@zhenbei/unilibs-icons';
import { Input } from './input';

function PasswordInput({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div data-slot='password-input' className='relative flex items-center'>
      <Input type={visible ? 'text' : 'password'} className={cn('pr-8', className)} {...props} />
      <button
        type='button'
        tabIndex={-1}
        aria-label={visible ? '隐藏密码' : '显示密码'}
        onClick={() => setVisible((prev) => !prev)}
        className='absolute right-2 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground'
      >
        <ViewIcon className={cn('size-3.5', visible && 'text-foreground')} />
      </button>
    </div>
  );
}

export { PasswordInput };
