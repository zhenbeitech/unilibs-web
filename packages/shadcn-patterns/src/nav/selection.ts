import { resolveSelectedMenuKey } from '@zhenbei/unilibs-web-utils';
import type { NavMenuNode } from './contracts';

export function firstLeafPath(node: NavMenuNode): string | undefined {
  if (!node.children?.length) {
    return node.key;
  }
  for (const child of node.children) {
    const hit = firstLeafPath(child);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

export function flattenNavLeaves(nodes: ReadonlyArray<NavMenuNode>): Array<NavMenuNode> {
  const leaves: Array<NavMenuNode> = [];
  const walk = (list: ReadonlyArray<NavMenuNode>) => {
    for (const node of list) {
      if (!node.children?.length) {
        leaves.push(node);
      } else {
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return leaves;
}

export function resolveActiveModuleKey(nodes: ReadonlyArray<NavMenuNode>, activeKey?: string): string | undefined {
  if (!activeKey) return undefined;
  const hitKey = resolveSelectedMenuKey([...nodes], activeKey);
  if (!hitKey) return undefined;

  const owns = (node: NavMenuNode): boolean => {
    if (node.key === hitKey) return true;
    return node.children?.some(owns) ?? false;
  };

  for (const moduleNode of nodes) {
    if (owns(moduleNode)) return moduleNode.key;
  }
  return undefined;
}

export function findNavModule(nodes: ReadonlyArray<NavMenuNode>, moduleKey?: string): NavMenuNode | undefined {
  if (!moduleKey) return undefined;
  return nodes.find((node) => node.key === moduleKey);
}
