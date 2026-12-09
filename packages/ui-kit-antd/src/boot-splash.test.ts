import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __resetBootSplashDismissed, dismissBootSplash } from './boot-splash';

function mountBootSplash() {
  const el = document.createElement('div');
  el.id = 'boot-splash';
  el.innerHTML = '<p>正在加载应用...</p>';
  document.body.appendChild(el);
  return el;
}

beforeEach(() => {
  __resetBootSplashDismissed();
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dismissBootSplash', () => {
  it('给内联画面加淡出类并在过渡后移除节点', () => {
    vi.useFakeTimers();
    const el = mountBootSplash();

    dismissBootSplash();

    expect(el.classList.contains('is-leaving')).toBe(true);
    expect(document.getElementById('boot-splash')).not.toBeNull();

    vi.advanceTimersByTime(240 + 60);
    expect(document.getElementById('boot-splash')).toBeNull();
  });

  it('幂等：重复调用不会重复调度', () => {
    vi.useFakeTimers();
    const el = mountBootSplash();

    dismissBootSplash();
    dismissBootSplash();

    expect(el.classList.contains('is-leaving')).toBe(true);
    vi.advanceTimersByTime(240 + 60);
    expect(document.getElementById('boot-splash')).toBeNull();
  });

  it('画面不存在时安全 no-op', () => {
    expect(() => dismissBootSplash()).not.toThrow();
  });
});
