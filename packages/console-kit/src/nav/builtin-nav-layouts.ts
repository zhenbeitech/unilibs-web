/**
 * 内置导航布局注册表条目（2026-09-24 设计 §3.3/§五）。
 * 注册顺序 = 设置抽屉选项顺序；宿主裁剪模式（不注册某项）时选项自动收敛；
 * 新模式 = 库内新 shell + 本列表追加一项，console 业务代码零改动。
 */

import type { NavLayoutDefinition } from './contracts';
import { ClassicNavShell } from './classic-nav-shell';
import { MixedNavShell } from './mixed-nav-shell';
import { RailNavShell } from './rail-nav-shell';
import { TopNavShell } from './top-nav-shell';
import { WorkspaceNavShell } from './workspace-nav-shell';

export const builtinNavLayouts: Array<NavLayoutDefinition> = [
  {
    mode: 'classic',
    label: '经典侧边栏',
    description: '常驻分组侧边栏，支持折叠与非桌面抽屉（现状壳的契约化收编）',
    supportsCollapse: true,
    Shell: ClassicNavShell,
  },
  {
    mode: 'mixed',
    label: '顶部模块+二级侧栏',
    description: '顶部一级模块条 + 当前模块分组树二级侧栏（默认模式）',
    supportsCollapse: true,
    Shell: MixedNavShell,
  },
  {
    mode: 'top',
    label: '纯顶部导航',
    description: '模块条 + 当前模块横向菜单，无侧栏，内容区横向空间最大化',
    supportsCollapse: false,
    Shell: TopNavShell,
  },
  {
    mode: 'rail',
    label: '双栏图标轨',
    description: '64px 图标轨 + 可停靠分组侧栏（Grafana 式），渠道能力位天然同构',
    supportsCollapse: true,
    Shell: RailNavShell,
  },
  {
    mode: 'workspace',
    label: '可隐藏工作区+命令面板',
    description: '模块分区单侧栏可整体隐藏，Cmd/Ctrl+K 命令面板兜底',
    supportsCollapse: true,
    Shell: WorkspaceNavShell,
  },
];
