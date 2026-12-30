import { describe, expect, it, vi } from 'vitest';

import { createNavTreeAdapter } from './nav-tree';
import type { NavModuleConfig, NavTreeMenuInput } from './nav-tree';

/** 扁平口径词汇（Catalog=0/Menu=1/Button=2/Embedded=3；骨=非目录即可作叶） */
const FLAT_VOCAB = { catalog: 0, leaf: 1 };
/** 严格口径词汇（Directory=1/Menu=2/Button=3；骨 === Menu 严格判定） */
const STRICT_VOCAB = { catalog: 1, leaf: 2, nonLeafTypes: [3] };

/** 图标解析桩：透传图标键名，便于断言 resolver 只在有图标串时被调用 */
const resolveIcon = (icon: string | undefined) => `icon:${icon}`;

const MENUS: Array<NavTreeMenuInput> = [
  { id: 'home', label: '工作台', router: '/home', order: 0, type: 1 },
  { id: 'g-customer', label: '客户管理', icon: 'TeamOutlined', order: 10, type: 0 },
  { id: 'c-labels', label: '客户标签', router: '/customer/labels', order: 12, parentId: 'g-customer', type: 1 },
  { id: 'c-list', label: '客户列表', router: '/customer/list', order: 11, parentId: 'g-customer', type: 1 },
  { id: 'g-empty', label: '空组', order: 30, type: 0 },
];

/** 模块故意乱序（order 20 在前）验证按 config order 排序；引用幽灵 id 验证跳过 */
const MODULES: Array<NavModuleConfig> = [
  { id: 'm-empty', label: '空模块', order: 20, groupIds: ['g-empty'] },
  { id: 'm-workbench', label: '工作台', icon: 'DashboardOutlined', order: 0, groupIds: ['g-customer'], topLeafIds: ['home', 'ghost-id'] },
];

describe('createNavTreeAdapter · buildNavTree（三层树骨逻辑）', () => {
  it('模块按 order 排序；topLeafIds 叶在前（未引用 id 跳过）；分组按自身 order、组内叶按 order；空组/空模块不出现；key=router', () => {
    const { buildNavTree } = createNavTreeAdapter({ typeVocab: FLAT_VOCAB });
    const tree = buildNavTree(MENUS, MODULES, resolveIcon);

    expect(tree).toEqual([
      {
        key: 'm-workbench',
        label: '工作台',
        icon: 'icon:DashboardOutlined',
        children: [
          { key: '/home', label: '工作台' },
          {
            key: 'g-customer',
            label: '客户管理',
            icon: 'icon:TeamOutlined',
            children: [
              { key: '/customer/list', label: '客户列表' },
              { key: '/customer/labels', label: '客户标签' },
            ],
          },
        ],
      },
    ]);
  });

  it('无 router 的顶层直挂叶：key 退回 id（不产生死锚点）', () => {
    const menus: Array<NavTreeMenuInput> = [{ id: 'no-route', label: '无路由叶', order: 0, type: 1 }];
    const modules: Array<NavModuleConfig> = [{ id: 'm', label: 'M', order: 0, groupIds: [], topLeafIds: ['no-route'] }];

    const { buildNavTree } = createNavTreeAdapter({ typeVocab: FLAT_VOCAB });
    expect(buildNavTree(menus, modules, resolveIcon)).toEqual([
      { key: 'm', label: 'M', children: [{ key: 'no-route', label: '无路由叶' }] },
    ]);
  });

  it('分组归组只认目录类型词汇值：叶类型 id 混进 groupIds 不产组', () => {
    const modules: Array<NavModuleConfig> = [{ id: 'm', label: 'M', order: 0, groupIds: ['home'] }];

    const { buildNavTree } = createNavTreeAdapter({ typeVocab: FLAT_VOCAB });
    expect(buildNavTree(MENUS, modules, resolveIcon)).toEqual([]);
  });
});

describe('createNavTreeAdapter · typeVocab 注入（两宿主口径逐字复刻）', () => {
  it('扁平口径：非目录即可作顶层直挂叶（骨 type !== Catalog 语义，Button 型直挂叶仍渲染）', () => {
    const menus: Array<NavTreeMenuInput> = [
      { id: 'btn', label: '按钮型直挂叶', router: '/btn', order: 0, type: 2 },
    ];
    const modules: Array<NavModuleConfig> = [{ id: 'm', label: 'M', order: 0, groupIds: [], topLeafIds: ['btn'] }];

    const { buildNavTree } = createNavTreeAdapter({ typeVocab: FLAT_VOCAB });
    expect(buildNavTree(menus, modules, resolveIcon)).toEqual([
      { key: 'm', label: 'M', children: [{ key: '/btn', label: '按钮型直挂叶' }] },
    ]);
  });

  it('严格口径：Button（nonLeafTypes）不可作直挂叶，Menu 可；目录归组判定用 Directory 值', () => {
    const menus: Array<NavTreeMenuInput> = [
      { id: 'dir', label: '目录', icon: 'FolderOutlined', order: 0, type: 1 },
      { id: 'leaf', label: '页面', router: '/page', order: 1, parentId: 'dir', type: 2 },
      { id: 'btn', label: '按钮', order: 2, type: 3 },
      { id: 'top-btn', label: '顶层按钮', order: 3, type: 3 },
    ];
    const modules: Array<NavModuleConfig> = [{ id: 'm', label: 'M', order: 0, groupIds: ['dir'], topLeafIds: ['top-btn'] }];

    const { buildNavTree } = createNavTreeAdapter({ typeVocab: STRICT_VOCAB });
    expect(buildNavTree(menus, modules, resolveIcon)).toEqual([
      {
        key: 'm',
        label: 'M',
        children: [{ key: 'dir', label: '目录', icon: 'icon:FolderOutlined', children: [{ key: '/page', label: '页面' }] }],
      },
    ]);
  });
});

describe('createNavTreeAdapter · deriveModules 注入', () => {
  it('注入的模块派生函数原样暴露（引用相等），可直连 buildNavTree 成管道', () => {
    // 严格口径下派生的最小样：顶层目录=收编组模块、顶层可路由叶=直挂模块
    const deriveModules = vi.fn((menus: Array<NavTreeMenuInput>): Array<NavModuleConfig> =>
      menus
        .filter((menu) => !menu.parentId)
        .map((menu) =>
          menu.type === 1
            ? { id: `m-${menu.id}`, label: menu.label, icon: menu.icon, order: menu.order, groupIds: [menu.id] }
            : { id: `m-${menu.id}`, label: menu.label, icon: menu.icon, order: menu.order, groupIds: [], topLeafIds: [menu.id] },
        ),
    );
    const adapter = createNavTreeAdapter({ typeVocab: STRICT_VOCAB, deriveModules });

    expect(adapter.deriveModules).toBe(deriveModules);

    const menus: Array<NavTreeMenuInput> = [
      { id: 'dir', label: '目录', order: 1, type: 1 },
      { id: 'page', label: '页面', router: '/page', order: 2, type: 2, parentId: 'dir' },
      { id: 'top', label: '顶层页', router: '/top', order: 0, type: 2 },
    ];
    const tree = adapter.buildNavTree(menus, adapter.deriveModules(menus), resolveIcon);
    expect(tree.map((node) => node.key)).toEqual(['m-top', 'm-dir']);
  });

  it('未注入 deriveModules 时该面不存在（静态模块配置宿主形态）', () => {
    const adapter = createNavTreeAdapter({ typeVocab: FLAT_VOCAB });
    expect(adapter.deriveModules).toBeUndefined();
    expect(typeof adapter.buildNavTree).toBe('function');
  });
});
