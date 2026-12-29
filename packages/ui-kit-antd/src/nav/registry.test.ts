/**
 * 导航布局注册表完整性（2026-09-24 设计 §3.3/§十三）：
 * builtinNavLayouts 恰好覆盖全部 NavLayoutMode 各一次（顺序=规范顺序）、
 * 每个定义字段齐备、未知/未注册模式回落 classic（永不白屏）。
 */

import { NAV_LAYOUT_MODES } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import { describe, expect, it } from 'vitest';

import { builtinNavLayouts } from './builtin-nav-layouts';
import { createNavLayoutRegistry, resolveNavLayout } from './registry';

describe('导航布局注册表', () => {
  const registry = createNavLayoutRegistry(builtinNavLayouts);

  it('注册表完整性：builtinNavLayouts 恰好覆盖全部 NavLayoutMode 各一次（顺序=规范顺序）', () => {
    expect(builtinNavLayouts.map((definition) => definition.mode)).toEqual([...NAV_LAYOUT_MODES]);
  });

  it('每个定义：label/description 非空、Shell 为组件、supportsCollapse 仅 top 为 false', () => {
    for (const definition of builtinNavLayouts) {
      expect(definition.label.trim()).not.toBe('');
      expect(definition.description.trim()).not.toBe('');
      expect(typeof definition.Shell).toBe('function');
      expect(definition.supportsCollapse).toBe(definition.mode !== 'top');
    }
  });

  it('get/list：list 返回注册顺序，get 未知模式返回 undefined', () => {
    expect(registry.list().map((definition) => definition.mode)).toEqual([...NAV_LAYOUT_MODES]);
    expect(registry.get('classic')?.Shell.name).toContain('ClassicNavShell');
    expect(registry.get('mixed')?.Shell.name).toContain('MixedNavShell');
    expect(registry.get('top')?.Shell.name).toContain('TopNavShell');
    expect(registry.get('rail')?.Shell.name).toContain('RailNavShell');
    expect(registry.get('workspace')?.Shell.name).toContain('WorkspaceNavShell');
    expect(registry.get('not-a-mode' as NavLayoutMode)).toBeUndefined();
  });

  it('resolveNavLayout：未知模式回落 classic（偏好值比代码新时的兜底）', () => {
    expect(resolveNavLayout(registry, 'not-a-mode' as NavLayoutMode).mode).toBe('classic');
  });

  it('resolveNavLayout：宿主裁剪 workspace 后该模式回落 classic（选项自动收敛）', () => {
    const trimmed = createNavLayoutRegistry(builtinNavLayouts.filter((definition) => definition.mode !== 'workspace'));
    expect(resolveNavLayout(trimmed, 'workspace').mode).toBe('classic');
  });

  it('resolveNavLayout：classic 未注册时回落注册表首项；空注册表是宿主编程错误', () => {
    const onlyTop = createNavLayoutRegistry(builtinNavLayouts.filter((definition) => definition.mode === 'top'));
    expect(resolveNavLayout(onlyTop, 'mixed').mode).toBe('top');

    expect(() => resolveNavLayout(createNavLayoutRegistry([]), 'classic')).toThrow();
  });
});
