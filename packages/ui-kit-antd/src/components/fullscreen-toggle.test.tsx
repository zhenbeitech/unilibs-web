import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FullscreenToggle } from './fullscreen-toggle';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积（同包内惯例）
afterEach(cleanup);

/**
 * jsdom 未实现 Fullscreen API，须整族打桩：
 * fullscreenElement 为可变 getter（各用例独立驱动），request/exit 为 spy。
 */
function stubFullscreenApi(initialElement: Element | null) {
  let current = initialElement;
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => current,
  });
  const requestFullscreen = vi.fn(() => {
    current = document.documentElement;
    return Promise.resolve();
  });
  const exitFullscreen = vi.fn(() => {
    current = null;
    return Promise.resolve();
  });
  Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, writable: true, value: requestFullscreen });
  Object.defineProperty(document, 'exitFullscreen', { configurable: true, writable: true, value: exitFullscreen });
  return {
    requestFullscreen,
    exitFullscreen,
    setFullscreenElement: (next: Element | null) => {
      current = next;
    },
  };
}

describe('FullscreenToggle（全屏切换按钮）', () => {
  it('非全屏态：渲染「全屏」+ 进入图标，点击调 requestFullscreen 并乐观切换到「退出全屏」', () => {
    const { requestFullscreen } = stubFullscreenApi(null);
    const { container } = render(<FullscreenToggle />);

    expect(screen.getByTitle('全屏')).toBeTruthy();
    expect(container.querySelector('[data-icon-name="Fullscreen"]')).toBeTruthy();

    fireEvent.click(screen.getByTitle('全屏'));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByTitle('退出全屏')).toBeTruthy();
    expect(container.querySelector('[data-icon-name="ExitFullscreen"]')).toBeTruthy();
  });

  it('全屏态：点击调 exitFullscreen 并回到「全屏」', () => {
    const { exitFullscreen } = stubFullscreenApi(document.documentElement);
    render(<FullscreenToggle />);

    fireEvent.click(screen.getByTitle('全屏'));
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByTitle('全屏')).toBeTruthy();
  });

  it('监听 fullscreenchange 同步状态（用户按 ESC 退出的场景）', () => {
    const { setFullscreenElement } = stubFullscreenApi(null);
    render(<FullscreenToggle />);

    // 原生事件回调里的 setState 须在 act 内冲刷（React 18+ 批处理）
    setFullscreenElement(document.documentElement);
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(screen.getByTitle('退出全屏')).toBeTruthy();

    setFullscreenElement(null);
    act(() => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(screen.getByTitle('全屏')).toBeTruthy();
  });

  it('requestFullscreen 抛错：静默兜底（log.error），状态停在「全屏」', () => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null });
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: vi.fn(() => {
        throw new Error('fullscreen denied');
      }),
    });

    render(<FullscreenToggle />);
    fireEvent.click(screen.getByTitle('全屏'));
    expect(screen.getByTitle('全屏')).toBeTruthy();
  });
});
