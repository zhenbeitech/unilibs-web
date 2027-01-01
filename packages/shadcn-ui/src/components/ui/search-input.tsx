import * as React from 'react';
import { cn } from '../../lib/utils';
import { CloseIcon, SearchIcon } from '@zhenbei/unilibs-icons';
import { Input } from './input';

export interface SearchInputProps extends Omit<React.ComponentProps<'input'>, 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  allowClear?: boolean;
}

function SearchInput({ value, onChange, onSearch, allowClear = true, className, onKeyDown, ...props }: SearchInputProps) {
  const hasValue = Boolean(value && value.length > 0);

  return (
    <div data-slot='search-input' className={cn('relative flex items-center', className)}>
      <SearchIcon className='pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground' />
      <Input
        type='search'
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === 'Enter') {
            onSearch?.(event.currentTarget.value);
          }
        }}
        className={cn('pl-8', allowClear && hasValue && 'pr-7')}
        {...props}
      />
      {allowClear && hasValue ? (
        <button
          type='button'
          aria-label='清空搜索'
          onClick={() => {
            onChange?.('');
            onSearch?.('');
          }}
          className='absolute right-2 inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground'
        >
          <CloseIcon className='size-3.5' />
        </button>
      ) : null}
    </div>
  );
}

export { SearchInput };
