import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Checkbox, SearchInput, cn } from '@zhenbei/unilibs-shadcn-ui';
import { DownIcon, NextIcon } from '@zhenbei/unilibs-icons';

export interface TreeNode {
  key: string;
  label: string;
  disabled?: boolean;
  icon?: ReactNode;
  children?: Array<TreeNode>;
}

export interface TreeViewProps {
  data: ReadonlyArray<TreeNode>;
  checkable?: boolean;
  checkStrictly?: boolean;
  checkedKeys?: ReadonlyArray<string>;
  onCheck?: (checkedKeys: Array<string>) => void;
  selectedKey?: string;
  onSelect?: (key: string, node: TreeNode) => void;
  defaultExpandedKeys?: ReadonlyArray<string>;
  searchable?: boolean;
  virtual?: boolean;
  height?: number;
  renderNodeExtra?: (node: TreeNode) => ReactNode;
  className?: string;
}

interface FlatRow {
  node: TreeNode;
  depth: number;
  hasChildren: boolean;
}

function collectDescendantKeys(node: TreeNode): Array<string> {
  const result: Array<string> = [node.key];
  if (node.children) {
    for (const child of node.children) {
      result.push(...collectDescendantKeys(child));
    }
  }
  return result;
}

function collectLeafKeys(node: TreeNode): Array<string> {
  if (!node.children?.length) return [node.key];
  return node.children.flatMap(collectLeafKeys);
}

function filterTree(nodes: ReadonlyArray<TreeNode>, query: string): Array<TreeNode> {
  const q = query.trim().toLowerCase();
  if (!q) return [...nodes];
  const out: Array<TreeNode> = [];
  for (const node of nodes) {
    const selfMatch = node.label.toLowerCase().includes(q) || node.key.toLowerCase().includes(q);
    if (node.children?.length) {
      if (selfMatch) out.push(node);
      else {
        const filtered = filterTree(node.children, q);
        if (filtered.length > 0) out.push({ ...node, children: filtered });
      }
    } else if (selfMatch) {
      out.push(node);
    }
  }
  return out;
}

export function TreeView({
  data,
  checkable = false,
  checkStrictly = false,
  checkedKeys = [],
  onCheck,
  selectedKey,
  onSelect,
  defaultExpandedKeys = [],
  searchable = false,
  virtual = false,
  height = 360,
  renderNodeExtra,
  className,
}: TreeViewProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(defaultExpandedKeys));
  const [query, setQuery] = useState('');
  const scrollParentRef = useRef<HTMLDivElement | null>(null);

  const filteredData = useMemo(() => (query.trim() ? filterTree(data, query) : data), [data, query]);
  const checkedSet = useMemo(() => new Set(checkedKeys), [checkedKeys]);

  const flatRows = useMemo<Array<FlatRow>>(() => {
    const rows: Array<FlatRow> = [];
    const forceExpand = Boolean(query.trim());
    const walk = (nodes: ReadonlyArray<TreeNode>, depth: number) => {
      for (const node of nodes) {
        const hasChildren = Boolean(node.children?.length);
        rows.push({ node, depth, hasChildren });
        if (hasChildren && (forceExpand || expanded.has(node.key))) {
          walk(node.children!, depth + 1);
        }
      }
    };
    walk(filteredData, 0);
    return rows;
  }, [expanded, filteredData, query]);

  // Precompute parent map for cascading reconciliation
  const parentMap = useMemo(() => {
    const map = new Map<string, TreeNode>();
    const walk = (nodes: ReadonlyArray<TreeNode>) => {
      for (const node of nodes) {
        if (node.children) {
          for (const child of node.children) {
            map.set(child.key, node);
          }
          walk(node.children);
        }
      }
    };
    walk(data);
    return map;
  }, [data]);

  const getCheckState = (node: TreeNode): 'checked' | 'indeterminate' | 'unchecked' => {
    if (checkStrictly || !node.children?.length) {
      return checkedSet.has(node.key) ? 'checked' : 'unchecked';
    }
    const leaves = collectLeafKeys(node);
    const checkedCount = leaves.filter((k) => checkedSet.has(k)).length;
    if (checkedCount === 0) return 'unchecked';
    if (checkedCount === leaves.length) return 'checked';
    return 'indeterminate';
  };

  const handleToggleCheck = (node: TreeNode, nextChecked: boolean) => {
    const next = new Set(checkedSet);
    if (checkStrictly) {
      if (nextChecked) next.add(node.key);
      else next.delete(node.key);
    } else {
      for (const key of collectDescendantKeys(node)) {
        if (nextChecked) next.add(key);
        else next.delete(key);
      }
      // Reconcile ancestors bottom-up
      let current = parentMap.get(node.key);
      while (current) {
        const leaves = collectLeafKeys(current);
        const allChecked = leaves.every((k) => next.has(k));
        if (allChecked) next.add(current.key);
        else next.delete(current.key);
        current = parentMap.get(current.key);
      }
    }
    onCheck?.(Array.from(next));
  };

  const toggleExpand = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const virtualizer = useVirtualizer({
    count: flatRows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 32,
    overscan: 8,
    enabled: virtual,
  });

  const renderRow = (row: FlatRow) => {
    const { node, depth, hasChildren } = row;
    const isExpanded = Boolean(query.trim()) || expanded.has(node.key);
    const state = checkable ? getCheckState(node) : 'unchecked';
    const isSelected = selectedKey === node.key;

    return (
      <div
        key={node.key}
        data-slot='tree-row'
        data-selected={isSelected || undefined}
        style={{ paddingLeft: depth * 18 + 6 }}
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-md pr-2 text-sm transition-colors hover:bg-muted',
          isSelected && 'bg-muted font-medium text-foreground',
        )}
      >
        {hasChildren ? (
          <button
            type='button'
            aria-label={isExpanded ? `收起 ${node.label}` : `展开 ${node.label}`}
            onClick={() => toggleExpand(node.key)}
            className='inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground'
          >
            {isExpanded ? <DownIcon className='size-3.5' /> : <NextIcon className='size-3.5' />}
          </button>
        ) : (
          <span className='inline-block w-5 shrink-0' />
        )}

        {checkable ? (
          <Checkbox
            aria-label={node.label}
            disabled={node.disabled}
            checked={state === 'checked'}
            indeterminate={state === 'indeterminate'}
            data-indeterminate={state === 'indeterminate' ? 'true' : undefined}
            onCheckedChange={(checked) => handleToggleCheck(node, Boolean(checked))}
          />
        ) : null}

        <button
          type='button'
          disabled={node.disabled}
          onClick={() => onSelect?.(node.key, node)}
          className='flex min-w-0 flex-1 items-center gap-1.5 truncate text-left text-foreground disabled:opacity-50'
        >
          {node.icon}
          <span className='truncate'>{node.label}</span>
        </button>

        {renderNodeExtra ? <div className='shrink-0'>{renderNodeExtra(node)}</div> : null}
      </div>
    );
  };

  return (
    <div data-slot='tree-view' className={cn('flex flex-col gap-2', className)}>
      {searchable ? <SearchInput value={query} onChange={setQuery} placeholder='搜索节点...' /> : null}
      {virtual ? (
        <div ref={scrollParentRef} style={{ height }} className='overflow-y-auto rounded-lg border border-border bg-card p-1'>
          {virtualizer.getVirtualItems().length > 0 ? (
            <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
              {virtualizer.getVirtualItems().map((vRow) => {
                const row = flatRows[vRow.index];
                if (!row) return null;
                return (
                  <div
                    key={row.node.key}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${vRow.start}px)` }}
                  >
                    {renderRow(row)}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='flex flex-col'>{flatRows.map(renderRow)}</div>
          )}
        </div>
      ) : (
        <div className='flex flex-col'>{flatRows.map(renderRow)}</div>
      )}
    </div>
  );
}
