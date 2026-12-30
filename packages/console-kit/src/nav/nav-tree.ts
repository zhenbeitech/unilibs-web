/**
 * 菜单适配器工厂：Menu[] + NavModuleConfig → NavMenuNode 三层树
 * （2026-09-24 console 多导航布局设计 §3.1/§4.4；2026-10-07 上移自三仓
 * console 壳件——宿主超集形态为骨、多仓同构实证，宿主差异收敛为两个注入位）
 *
 * @description 输入是单源管道下游的 availableMenus（getMenusForTier 能力过滤 →
 * projectUserMenu state/判权），输出是本包 nav 契约的中立树——五种布局 shell
 * 只消费这棵树，任何模式不自建第二份菜单数据（§十二.1）。引用不在 menus 里的
 * id（已被能力过滤/不存在）→ 跳过；模块无任何可见子节点 → 整模块不出现
 * （模块可见性是派生值，§四.3）。
 *
 * 宿主注入位（端口化）：
 * - typeVocab：菜单类型词汇表——扁平口径宿主注入 { catalog: 0, leaf: 1 }
 *   （Catalog=0/Menu=1/Button=2/Embedded=3，骨口径=非目录即可作顶层直挂叶）；
 *   严格口径宿主注入 { catalog: 1, leaf: 2, nonLeafTypes: [3] }（Directory=1/Menu=2/
 *   Button=3，骨口径 === Menu 严格判定，枚举全集下等价于非目录且非 Button）；
 * - deriveModules：模块层派生（无静态模块 IA 的宿主用，严格口径宿主的
 *   deriveNavModules「顶层每个目录/顶层叶 = 一个模块」即注入此口；有静态模块
 *   配置的宿主不注入）。
 */

import type { ReactNode } from 'react';

import type { NavMenuNode } from './contracts';

/**
 * 菜单输入的结构子集。单源管道两段的 Menu 契约不同（静态树 = api-sdk Menu、
 * 投影链产出 = react-runtime Menu，后者 parentId 可为 null），适配器只依赖公共形状，
 * 不与任一契约耦合。
 */
export interface NavTreeMenuInput {
  id: string;
  label: string;
  router?: string;
  icon?: string;
  order: number;
  parentId?: string | null;
  type: number;
}

/** 图标解析（宿主 ICON_MAP 产出渲染结果；库不认图标键名） */
export type NavIconResolver = (icon: string | undefined) => ReactNode;

/** 模块配置（收编分组/顶层直挂叶；静态配置宿主手写、派生宿主经 deriveModules 产出） */
export interface NavModuleConfig {
  id: string;
  label: string;
  icon?: string;
  order: number;
  groupIds: string[];
  topLeafIds?: string[];
}

/**
 * 菜单类型词汇表（宿主把自家 MenuType 枚举的语义角色值注入，库不认任何宿主枚举）。
 * 运行时判定：目录 = type === catalog；顶层直挂叶 = 非目录且不在 nonLeafTypes
 * （缺省无排除——扁平口径骨的 type !== Catalog 口径原样；严格口径注入 [Button]
 * 复刻 === Menu 严格口径）。leaf 为可路由叶的语义锚（宿主派生逻辑/文档用）。
 */
export interface NavMenuTypeVocab {
  /** 目录/分组类 type 值（扁平口径 Catalog=0；严格口径 Directory=1） */
  catalog: number;
  /** 可路由叶 type 值（两口径均为 MenuType.Menu：扁平口径 1 / 严格口径 2） */
  leaf: number;
  /** 不可作顶层直挂叶的其余 type 值（如严格口径 Button=3）；缺省空 = 非目录皆可作叶 */
  nonLeafTypes?: ReadonlyArray<number>;
}

export interface CreateNavTreeAdapterOptions {
  typeVocab: NavMenuTypeVocab;
  /** 模块层派生（可选注入；派生宿主 wire 进 adapter.deriveModules 面） */
  deriveModules?: (menus: Array<NavTreeMenuInput>) => Array<NavModuleConfig>;
}

export interface NavTreeAdapter {
  /**
   * 逐模块（config order 排序）：topLeafIds 叶在前 → groupIds 分组（组间按分组
   * 自身 order 排序，保持被收编分组的现状相对次序）→ NavMenuNode 三层树。
   */
  buildNavTree(menus: Array<NavTreeMenuInput>, modules: Array<NavModuleConfig>, resolveIcon: NavIconResolver): Array<NavMenuNode>;
  /** 模块层派生（宿主注入面；未注入时不存在该属性） */
  deriveModules?: (menus: Array<NavTreeMenuInput>) => Array<NavModuleConfig>;
}

export function createNavTreeAdapter({ typeVocab, deriveModules }: CreateNavTreeAdapterOptions): NavTreeAdapter {
  const nonLeafTypes = new Set(typeVocab.nonLeafTypes ?? []);
  /** 目录（分组）判定 */
  const isCatalog = (type: number) => type === typeVocab.catalog;
  /** 顶层直挂叶判定：非目录且不在排除表 */
  const isLeaf = (type: number) => type !== typeVocab.catalog && !nonLeafTypes.has(type);

  function toLeafNode(menu: NavTreeMenuInput): NavMenuNode {
    // 叶子 key=路由路径（同时作为 <a href>）；无 router 的叶子退回 id（不产生死锚点）
    return { key: menu.router || menu.id, label: menu.label };
  }

  /** 组内叶按 menu order 排序；空组不产节点（能力过滤后整组消失语义穿透模块层） */
  function toGroupNode(group: NavTreeMenuInput, leaves: Array<NavTreeMenuInput>, resolveIcon: NavIconResolver): NavMenuNode | undefined {
    const children = [...leaves].sort((a, b) => a.order - b.order).map(toLeafNode);
    if (children.length === 0) {
      return undefined;
    }
    return {
      key: group.id,
      label: group.label,
      icon: group.icon ? resolveIcon(group.icon) : undefined,
      children,
    };
  }

  function buildNavTree(menus: Array<NavTreeMenuInput>, modules: Array<NavModuleConfig>, resolveIcon: NavIconResolver): Array<NavMenuNode> {
    const menuById = new Map(menus.map((menu) => [menu.id, menu]));

    const tree: Array<NavMenuNode> = [];
    for (const module of [...modules].sort((a, b) => a.order - b.order)) {
      const children: Array<NavMenuNode> = [];

      for (const leafId of module.topLeafIds ?? []) {
        const menu = menuById.get(leafId);
        // 顶层直挂叶是可路由叶（带 router）；不在 menus（能力过滤/不存在）→ 跳过
        if (menu && isLeaf(menu.type)) {
          children.push(toLeafNode(menu));
        }
      }

      const groups = module.groupIds
        .map((groupId) => menuById.get(groupId))
        .filter((menu): menu is NavTreeMenuInput => !!menu && isCatalog(menu.type))
        .sort((a, b) => a.order - b.order);
      for (const group of groups) {
        const groupLeaves = menus.filter((menu) => menu.parentId === group.id);
        const groupNode = toGroupNode(group, groupLeaves, resolveIcon);
        if (groupNode) {
          children.push(groupNode);
        }
      }

      // 模块无任何可见子节点 → 整模块不出现（能力位天然同构，零灰显死位）
      if (children.length > 0) {
        tree.push({
          key: module.id,
          label: module.label,
          icon: module.icon ? resolveIcon(module.icon) : undefined,
          children,
        });
      }
    }

    return tree;
  }

  return deriveModules ? { buildNavTree, deriveModules } : { buildNavTree };
}
