/**
 * 导航布局统一注册（模式 key → 实现，2026-09-24 设计 §3.3）。
 * 三条纪律：设置抽屉选项由 registry 驱动（宿主裁剪模式时选项自动收敛）；
 * 模式枚举只有一份（@zhenbei/unilibs-web-utils 的 NavLayoutMode）；新模式 = 库内新 shell +
 * builtinNavLayouts 追加一项，宿主业务代码零改动。
 */

import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutDefinition, NavLayoutRegistry } from './contracts';

export function createNavLayoutRegistry(definitions: Array<NavLayoutDefinition>): NavLayoutRegistry {
  const byMode = new Map(definitions.map((definition) => [definition.mode, definition]));

  return {
    get: (mode) => byMode.get(mode),
    list: () => [...definitions],
  };
}

/**
 * 偏好 → 契约实现。未知/未注册模式回落 classic（偏好值比代码新或宿主裁剪了模式时
 * 的兜底，永不白屏）；classic 自身未注册时回落注册表首项；空注册表是宿主编程错误。
 */
export function resolveNavLayout(registry: NavLayoutRegistry, mode: NavLayoutMode): NavLayoutDefinition {
  const hit = registry.get(mode) ?? registry.get('classic') ?? registry.list()[0];
  if (!hit) {
    throw new Error('createNavLayoutRegistry 不接受空 definitions 列表');
  }
  return hit;
}
