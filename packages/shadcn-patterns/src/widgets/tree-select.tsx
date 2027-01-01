import { useMemo, useState } from 'react';
import { Button, Popover, PopoverContent, PopoverTrigger, cn } from '@zhenbei/unilibs-shadcn-ui';
import { CloseIcon, DownIcon } from '@zhenbei/unilibs-icons';
import { TreeView, type TreeNode } from './tree-view';

export interface TreeSelectProps {
  data: ReadonlyArray<TreeNode>;
  value?: string | Array<string>;
  onChange?: (value: string | Array<string> | undefined) => void;
  multiple?: boolean;
  searchable?: boolean;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
}

function indexTreeLabels(nodes: ReadonlyArray<TreeNode>, out = new Map<string, string>()): Map<string, string> {
  for (const node of nodes) {
    out.set(node.key, node.label);
    if (node.children?.length) indexTreeLabels(node.children, out);
  }
  return out;
}

export function TreeSelect({
  data,
  value,
  onChange,
  multiple = false,
  searchable = true,
  placeholder = '请选择',
  disabled = false,
  allowClear = true,
  className,
}: TreeSelectProps) {
  const [open, setOpen] = useState(false);
  const labelMap = useMemo(() => indexTreeLabels(data), [data]);

  const selectedKeys = useMemo(() => {
    if (multiple) return Array.isArray(value) ? value : value ? [value] : [];
    return typeof value === 'string' && value ? [value] : [];
  }, [multiple, value]);

  const display =
    selectedKeys.length === 0
      ? placeholder
      : selectedKeys.map((k) => labelMap.get(k) ?? k).join(', ');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            type='button'
            variant='outline'
            disabled={disabled}
            className={cn('w-full justify-between font-normal', selectedKeys.length === 0 && 'text-muted-foreground', className)}
          />
        }
      >
        <span className='truncate'>{display}</span>
        <span className='flex shrink-0 items-center gap-1 text-muted-foreground'>
          {allowClear && selectedKeys.length > 0 && !disabled ? (
            <span
              role='button'
              tabIndex={0}
              aria-label='清空选择'
              onClick={(e) => {
                e.stopPropagation();
                onChange?.(multiple ? [] : undefined);
              }}
              className='inline-flex hover:text-foreground'
            >
              <CloseIcon className='size-3.5' />
            </span>
          ) : null}
          <DownIcon className='size-4' />
        </span>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-(--anchor-width) min-w-64 p-2'>
        <div className='max-h-72 overflow-y-auto'>
          <TreeView
            data={data}
            searchable={searchable}
            checkable={multiple}
            checkedKeys={multiple ? selectedKeys : undefined}
            onCheck={multiple ? (keys) => onChange?.(keys) : undefined}
            selectedKey={!multiple ? selectedKeys[0] : undefined}
            onSelect={
              !multiple
                ? (key) => {
                    onChange?.(key);
                    setOpen(false);
                  }
                : undefined
            }
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
