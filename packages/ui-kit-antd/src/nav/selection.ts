/**
 * nav 域 selection 辅助：机制一律薄 re-wrap 库内已有泛型版
 * （@zhenbei/unilibs-web-utils/navigation 的 resolveSelectedMenuKey/getOpenKeys——叶级精确优先、
 * 其余最长前缀匹配），宿主不复制第二份。
 */

import { resolveSelectedMenuKey } from '@zhenbei/unilibs-web-utils';
import type { NavMenuNode } from './contracts';

/** 深度优先第一个叶子（无子节点）的 key；模块条/rail 图标/分区标题的落地首叶 */
export function firstLeafPath(node: NavMenuNode): string | undefined {
  if (!node.children?.length) {
    return node.key;
  }

  for (const child of node.children) {
    const hit = firstLeafPath(child);
    if (hit !== undefined) {
      return hit;
    }
  }

  return undefined;
}

/** 扁平化全部叶子（命令面板索引/叶子不丢恒等式断言用；顺序=树先序） */
export function flattenNavLeaves(nodes: Array<NavMenuNode>): Array<NavMenuNode> {
  const leaves: Array<NavMenuNode> = [];

  const walk = (list: Array<NavMenuNode>) => {
    for (const node of list) {
      if (!node.children?.length) {
        leaves.push(node);
        continue;
      }
      walk(node.children);
    }
  };

  walk(nodes);
  return leaves;
}

/**
 * activeModuleKey 钉死语义（2026-09-24 设计 §3.3，防 /enterprise 前缀陷阱）：
 * 不按模块 key 做前缀匹配——模块 key 是 m-*，且顶层叶 /enterprise 是全部企业路由
 * 的前缀，按「第一个子树含前缀 key」实现会让工作台模块吞掉一切路由。口径：
 * 先用 utils 泛型 resolveSelectedMenuKey 在整棵模块树上解析命中节点，再向上取该
 * 节点的顶层祖先模块；无命中（孤儿路由/404）→ undefined：模块条无高亮、二级栏
 * 渲染空态，不保持上一模块（保持 pathname 纯函数，无隐藏状态）。
 */
export function resolveActiveModuleKey(nodes: Array<NavMenuNode>, activeKey?: string): string | undefined {
  if (!activeKey) {
    return undefined;
  }

  const hitKey = resolveSelectedMenuKey(nodes, activeKey);
  if (!hitKey) {
    return undefined;
  }

  const owns = (node: NavMenuNode): boolean => {
    if (node.key === hitKey) {
      return true;
    }
    return node.children?.some(owns) ?? false;
  };

  for (const moduleNode of nodes) {
    if (owns(moduleNode)) {
      return moduleNode.key;
    }
  }

  return undefined;
}

/** 摘掉模块层：classic 现状口径是两级树（分组→叶），把各模块子树按序拼接，并透传模块级 section 分组标注 */
export function stripNavModuleLayer(nodes: Array<NavMenuNode>): Array<NavMenuNode> {
  return nodes.flatMap((moduleNode) =>
    (moduleNode.children ?? []).map((child) =>
      moduleNode.section && !child.section ? { ...child, section: moduleNode.section } : child,
    ),
  );
}

/** 取模块子树（mixed 二级栏 / rail 次级栏 / top 次行）；未命中返回 undefined（空态回落） */
export function findNavModule(nodes: Array<NavMenuNode>, moduleKey?: string): NavMenuNode | undefined {
  if (!moduleKey) {
    return undefined;
  }
  return nodes.find((node) => node.key === moduleKey);
}
