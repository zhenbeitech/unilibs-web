// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createOverlayEngine } from './overlay-engine';

describe('createOverlayEngine', () => {
  it('mount 后按 corner 模式定位（含滚动补偿与视口钳制）', () => {
    const engine = createOverlayEngine();
    const host = document.createElement('textarea');
    document.body.appendChild(host);
    const dot = document.createElement('button');
    dot.style.width = '22px'; dot.style.height = '22px';
    const rect = { top: 50, left: 50, right: 350, bottom: 150, width: 300, height: 100 } as DOMRect;
    const h = engine.mount(dot, () => rect, { mode: 'corner', size: { width: 22, height: 22 } });
    const top = Number(dot.style.top.replace('px', ''));
    const left = Number(dot.style.left.replace('px', ''));
    expect(top).toBe(150 - 22 - 4);   // bottom - size - margin
    expect(left).toBe(350 - 22 - 4);
    h.destroy();
    engine.destroy();
  });

  it('anchor 返回 null 时 update 触发自动销毁', () => {
    const engine = createOverlayEngine();
    const el = document.createElement('div');
    let alive = true;
    const h = engine.mount(el, () => (alive ? ({} as DOMRect) : null), { mode: 'below' });
    alive = false;
    h.update();
    expect(el.isConnected).toBe(false);
    engine.destroy();
  });

  it('below 模式右溢出时钳制回视口内', () => {
    const engine = createOverlayEngine();
    const el = document.createElement('div');
    const rect = { top: 100, left: 1900, right: 2000, bottom: 120, width: 100, height: 20 } as DOMRect;
    engine.mount(el, () => rect, { mode: 'below', size: { width: 200, height: 100 } });
    const left = Number(el.style.left.replace('px', ''));
    expect(left).toBeLessThanOrEqual(window.innerWidth);
    engine.destroy();
  });
});
