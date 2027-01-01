import * as React from 'react';
import { cn } from '../../lib/utils';
import { CheckIcon, CloseIcon, DownIcon } from '@zhenbei/unilibs-icons';
import { Badge } from './badge';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { SearchInput } from './search-input';

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  options: ReadonlyArray<ComboboxOption>;
  value?: string | Array<string>;
  onChange?: (value: string | Array<string> | undefined) => void;
  multiple?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
}

function Combobox({
  options,
  value,
  onChange,
  multiple = false,
  placeholder = '请选择',
  searchPlaceholder = '搜索选项...',
  emptyText = '无匹配项',
  disabled = false,
  allowClear = true,
  className,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const selectedList = React.useMemo(() => {
    if (multiple) return Array.isArray(value) ? value : value ? [value] : [];
    return typeof value === 'string' && value ? [value] : [];
  }, [multiple, value]);

  const selectedSet = React.useMemo(() => new Set(selectedList), [selectedList]);
  const optionMap = React.useMemo(() => new Map(options.map((opt) => [opt.value, opt])), [options]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q) || opt.description?.toLowerCase().includes(q));
  }, [options, query]);

  const handleSelect = (optValue: string) => {
    if (multiple) {
      const next = selectedSet.has(optValue) ? selectedList.filter((v) => v !== optValue) : [...selectedList, optValue];
      onChange?.(next);
    } else {
      onChange?.(optValue);
      setOpen(false);
    }
  };

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation();
    onChange?.(multiple ? [] : undefined);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery('');
      }}
    >
      <PopoverTrigger
        disabled={disabled}
        nativeButton={false}
        render={
          <div
            role='combobox'
            aria-expanded={open}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : 0}
            data-slot='combobox-trigger'
            className={cn(
              'flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 py-1 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:bg-input/30',
              className,
            )}
          />
        }
      >
        <span className='flex min-w-0 flex-1 flex-wrap items-center gap-1'>
          {selectedList.length === 0 ? (
            <span className='truncate text-muted-foreground'>{placeholder}</span>
          ) : multiple ? (
            selectedList.map((val) => {
              const label = optionMap.get(val)?.label ?? val;
              return (
                <Badge key={val} variant='secondary' className='gap-1'>
                  <span>{label}</span>
                  <span
                    role='button'
                    tabIndex={0}
                    aria-label={`移除 ${label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange?.(selectedList.filter((v) => v !== val));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onChange?.(selectedList.filter((v) => v !== val));
                      }
                    }}
                    className='inline-flex cursor-pointer text-muted-foreground hover:text-foreground'
                  >
                    <CloseIcon className='size-3' />
                  </span>
                </Badge>
              );
            })
          ) : (
            <span className='truncate'>
              {selectedList[0] !== undefined ? (optionMap.get(selectedList[0])?.label ?? selectedList[0]) : null}
            </span>
          )}
        </span>
        <span className='flex shrink-0 items-center gap-1 text-muted-foreground'>
          {allowClear && selectedList.length > 0 && !disabled ? (
            <span role='button' tabIndex={0} aria-label='清空已选' onClick={handleClear} className='inline-flex cursor-pointer hover:text-foreground'>
              <CloseIcon className='size-3.5' />
            </span>
          ) : null}
          <DownIcon className='size-4' />
        </span>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-(--anchor-width) min-w-56 p-1.5'>
        <SearchInput value={query} onChange={setQuery} placeholder={searchPlaceholder} className='mb-1.5' />
        <div role='listbox' aria-multiselectable={multiple} className='max-h-60 overflow-y-auto'>
          {filtered.length === 0 ? (
            <div className='px-2 py-4 text-center text-xs text-muted-foreground'>{emptyText}</div>
          ) : (
            filtered.map((opt) => {
              const checked = selectedSet.has(opt.value);
              return (
                <button
                  key={opt.value}
                  type='button'
                  role='option'
                  aria-selected={checked}
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt.value)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50',
                    checked && 'bg-muted/70 font-medium',
                  )}
                >
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate'>{opt.label}</span>
                    {opt.description ? <span className='block truncate text-xs text-muted-foreground'>{opt.description}</span> : null}
                  </span>
                  {checked ? <CheckIcon className='size-4 shrink-0 text-primary' /> : null}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { Combobox };
