/**
 * nav selection 辅助语义（2026-09-24 设计 §3.3/§四.4）：
 * resolveActiveModuleKey 钉死口径（叶级解析 + 顶层祖先、/enterprise 前缀陷阱、
 * 孤儿路由 undefined）、firstLeafPath、flattenNavLeaves、stripNavModuleLayer。
 */

import { describe, expect, it } from 'vitest';

import type { NavMenuNode } from './contracts';
import { findNavModule, firstLeafPath, flattenNavLeaves, resolveActiveModuleKey, stripNavModuleLayer } from './selection';

/** 三层树 fixture：模块 → 分组 → 叶（顶层直挂叶+分组，与 console 适配器产物同构） */
const TREE: Array<NavMenuNode> = [
  {
    key: 'm-workbench',
    label: '工作台',
    children: [
      { key: '/enterprise', label: '工作台' },
      {
        key: 'g-reports',
        label: '报表',
        children: [
          { key: '/enterprise/reports/overview', label: '报表概览' },
          { key: '/enterprise/reports/detail', label: '报表明细' },
        ],
      },
    ],
  },
  {
    key: 'm-customer',
    label: '客户运营',
    children: [
      {
        key: 'g-cop',
        label: '群运营',
        children: [
          { key: '/enterprise/cop/mass', label: '群发' },
          { key: '/enterprise/cop/history', label: '群发记录' },
        ],
      },
    ],
  },
];

describe('resolveActiveModuleKey（钉死语义）', () => {
  it('顶层直挂叶精确命中：/enterprise → m-workbench', () => {
    expect(resolveActiveModuleKey(TREE, '/enterprise')).toBe('m-workbench');
  });

  it('/enterprise 前缀陷阱：/enterprise/cop/mass → m-customer（而非按前缀吞掉的 m-workbench）', () => {
    expect(resolveActiveModuleKey(TREE, '/enterprise/cop/mass')).toBe('m-customer');
  });

  it('无菜单前缀的孤儿路由 → undefined（模块条无高亮、二级栏空态，不保持上一模块）', () => {
    expect(resolveActiveModuleKey(TREE, '/nonexistent')).toBeUndefined();
  });

  it('无 activeKey → undefined', () => {
    expect(resolveActiveModuleKey(TREE)).toBeUndefined();
    expect(resolveActiveModuleKey(TREE, undefined)).toBeUndefined();
  });

  it('空树 → undefined', () => {
    expect(resolveActiveModuleKey([], '/enterprise')).toBeUndefined();
  });
});

describe('firstLeafPath / flattenNavLeaves', () => {
  it('firstLeafPath：深取第一个可见叶（顶层直挂叶优先于分组）', () => {
    expect(firstLeafPath(TREE[0])).toBe('/enterprise');
    expect(firstLeafPath(TREE[1])).toBe('/enterprise/cop/mass');
  });

  it('flattenNavLeaves：全部叶子按先序扁平化（命令面板/叶子不丢恒等式索引）', () => {
    expect(flattenNavLeaves(TREE).map((leaf) => leaf.key)).toEqual([
      '/enterprise',
      '/enterprise/reports/overview',
      '/enterprise/reports/detail',
      '/enterprise/cop/mass',
      '/enterprise/cop/history',
    ]);
  });
});

describe('stripNavModuleLayer / findNavModule', () => {
  it('stripNavModuleLayer：摘掉模块层得两级树（classic 现状口径），顶层直挂叶原位保留', () => {
    const stripped = stripNavModuleLayer(TREE);
    expect(stripped.map((node) => node.key)).toEqual(['/enterprise', 'g-reports', 'g-cop']);
  });

  it('findNavModule：按模块 key 取子树；未命中/缺省返回 undefined', () => {
    expect(findNavModule(TREE, 'm-customer')?.label).toBe('客户运营');
    expect(findNavModule(TREE, 'm-nope')).toBeUndefined();
    expect(findNavModule(TREE)).toBeUndefined();
  });
});
