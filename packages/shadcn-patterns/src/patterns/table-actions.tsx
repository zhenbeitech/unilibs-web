import type * as React from 'react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
} from '@zhenbei/unilibs-shadcn-ui';
import { MoreIcon } from '@zhenbei/unilibs-icons';
import { useConfirm, type ConfirmOptions } from '../feedback/confirm-provider';

export interface TableActionItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  onClick: () => void | Promise<void>;
  disabled?: boolean;
  hidden?: boolean;
  destructive?: boolean;
  dividerBefore?: boolean;
  confirm?: ConfirmOptions;
}

export interface TableActionsProps {
  primary?: ReadonlyArray<TableActionItem>;
  items?: ReadonlyArray<TableActionItem>;
  moreLabel?: string;
  className?: string;
}

export function TableActions({
  primary = [],
  items = [],
  moreLabel = '更多操作',
  className,
}: TableActionsProps) {
  const confirm = useConfirm();

  const visiblePrimary = primary.filter((item) => !item.hidden);
  const visibleMenu = items.filter((item) => !item.hidden);

  const runItem = async (action: TableActionItem) => {
    if (action.disabled) return;
    if (action.confirm) {
      const confirmed = await confirm({
        destructive: action.destructive,
        ...action.confirm,
      });
      if (!confirmed) return;
    }
    await action.onClick();
  };

  return (
    <div data-slot='table-actions' className={cn('inline-flex items-center justify-end gap-1.5', className)}>
      {visiblePrimary.map((action) => (
        <Button
          key={action.key}
          type='button'
          variant={action.destructive ? 'destructive' : 'outline'}
          size='xs'
          disabled={action.disabled}
          onClick={() => void runItem(action)}
          className='h-7 px-2.5 text-xs font-normal'
        >
          {action.icon}
          {action.label}
        </Button>
      ))}
      {visibleMenu.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type='button'
                variant='outline'
                size='icon-xs'
                aria-label={moreLabel}
                className='size-7 border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
              />
            }
          >
            <MoreIcon className='size-3.5 rotate-90' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='min-w-[144px]'>
            {visibleMenu.map((action, idx) => (
              <div key={action.key}>
                {action.dividerBefore && idx > 0 ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem
                  disabled={action.disabled}
                  variant={action.destructive ? 'destructive' : 'default'}
                  onClick={() => void runItem(action)}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
