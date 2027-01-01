import { useEffect, useMemo, type ReactNode } from 'react';
import { Command } from 'cmdk';
import { Dialog, DialogContent, DialogTitle } from '@zhenbei/unilibs-shadcn-ui';
import { SearchIcon } from '@zhenbei/unilibs-icons';
import { flattenNavLeaves, type NavMenuNode } from '../nav';

export interface CommandPaletteItem {
  id: string;
  label: string;
  group?: string;
  description?: string;
  keywords?: Array<string>;
  icon?: ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  menu?: ReadonlyArray<NavMenuNode>;
  onNavigate?: (path: string) => void;
  extraCommands?: ReadonlyArray<CommandPaletteItem>;
  placeholder?: string;
}

export function useCommandPaletteShortcut(onToggle: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onToggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onToggle]);
}

export function CommandPalette({
  open,
  onClose,
  menu = [],
  onNavigate,
  extraCommands = [],
  placeholder = '搜索页面或命令...',
}: CommandPaletteProps) {
  const navLeaves = useMemo(() => flattenNavLeaves(menu), [menu]);

  const groupedExtra = useMemo(() => {
    const groups = new Map<string, Array<CommandPaletteItem>>();
    for (const item of extraCommands) {
      const group = item.group ?? '快捷操作';
      const list = groups.get(group) ?? [];
      list.push(item);
      groups.set(group, list);
    }
    return Array.from(groups.entries());
  }, [extraCommands]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className='overflow-hidden p-0 sm:max-w-lg'>
        <DialogTitle className='sr-only'>命令面板</DialogTitle>
        <Command className='flex flex-col bg-popover text-popover-foreground'>
          <div className='flex items-center gap-2 border-b border-border px-3 py-2.5'>
            <SearchIcon className='size-4 shrink-0 text-muted-foreground' />
            <Command.Input
              placeholder={placeholder}
              className='flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground'
            />
          </div>
          <Command.List className='max-h-80 overflow-y-auto p-1.5'>
            <Command.Empty className='py-8 text-center text-xs text-muted-foreground'>无匹配结果</Command.Empty>
            {navLeaves.length > 0 ? (
              <Command.Group heading='页面导航' className='[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase'>
                {navLeaves.map((leaf) => (
                  <Command.Item
                    key={leaf.key}
                    value={`${leaf.label} ${leaf.key}`}
                    onSelect={() => {
                      onNavigate?.(leaf.key);
                      onClose();
                    }}
                    className='flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-sm text-foreground aria-selected:bg-muted'
                  >
                    <span className='flex items-center gap-2 truncate'>
                      {leaf.icon}
                      <span className='truncate'>{leaf.label}</span>
                    </span>
                    <span className='font-mono text-xs text-muted-foreground'>{leaf.key}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}

            {groupedExtra.map(([group, items]) => (
              <Command.Group key={group} heading={group} className='mt-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase'>
                {items.map((item) => (
                  <Command.Item
                    key={item.id}
                    value={[item.label, item.description ?? '', ...(item.keywords ?? [])].join(' ')}
                    onSelect={() => {
                      item.onSelect();
                      onClose();
                    }}
                    className='flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-sm text-foreground aria-selected:bg-muted'
                  >
                    <span className='flex items-center gap-2 truncate'>
                      {item.icon}
                      <span className='truncate'>{item.label}</span>
                    </span>
                    {item.description ? <span className='text-xs text-muted-foreground'>{item.description}</span> : null}
                  </Command.Item>
                ))}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
