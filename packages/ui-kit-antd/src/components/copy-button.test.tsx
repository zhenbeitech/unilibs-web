import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CopyButton } from './copy-button';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** jsdom 无 navigator.clipboard / document.execCommand，逐用例打桩 */
function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

function stubExecCommand(copied: boolean) {
  const execCommand = vi.fn(() => copied);
  Object.defineProperty(document, 'execCommand', { configurable: true, writable: true, value: execCommand });
  return execCommand;
}

// 注：icon 的 antd span 带 aria-label，按钮可访问名 =「copy 复制」复合——用 role 定按钮、
// 文案断言用 getByText，不与图标 aria 词汇耦合。
function button(): HTMLElement {
  return screen.getByRole('button');
}

describe('CopyButton（复制按钮）', () => {
  it('缺省实现：走 navigator.clipboard，成功后显示「已复制」并在 1.5s 回落', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);

    render(<CopyButton text='hello' />);
    fireEvent.click(button());

    expect(writeText).toHaveBeenCalledWith('hello');
    await act(async () => {});
    expect(screen.getByText('已复制')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText('复制')).toBeTruthy();
  });

  it('onCopy 注入口：宿主实现被调用且成功反馈生效（同步 boolean 返回亦可）', async () => {
    const onCopy = vi.fn(() => true);

    render(<CopyButton text='abc' onCopy={onCopy} />);
    fireEvent.click(button());

    expect(onCopy).toHaveBeenCalledWith('abc');
    await act(async () => {});
    expect(screen.getByText('已复制')).toBeTruthy();
  });

  it('onCopy 返回 false：不进入已复制态', async () => {
    render(<CopyButton text='abc' onCopy={() => false} />);
    fireEvent.click(button());
    await act(async () => {});
    expect(screen.getByText('复制')).toBeTruthy();
  });

  it('clipboard 失败降级 execCommand：textarea 中转 + 移除，成功仍显示「已复制」', async () => {
    vi.useFakeTimers();
    stubClipboard(() => Promise.reject(new Error('clipboard denied')));
    const execCommand = stubExecCommand(true);

    render(<CopyButton text='fallback' />);
    fireEvent.click(button());
    await act(async () => {});

    expect(execCommand).toHaveBeenCalledWith('copy');
    // 降级中转 textarea 用后即收，不在 DOM 残留
    expect(document.querySelector('textarea')).toBeNull();
    expect(screen.getByText('已复制')).toBeTruthy();
  });

  it('clipboard 与 execCommand 双失败：静默保持「复制」', async () => {
    stubClipboard(() => Promise.reject(new Error('clipboard denied')));
    stubExecCommand(false);

    render(<CopyButton text='doomed' />);
    fireEvent.click(button());
    await act(async () => {});
    expect(screen.getByText('复制')).toBeTruthy();
  });

  it('label 可自定义', () => {
    render(<CopyButton text='x' label='复制链接' onCopy={() => false} />);
    expect(screen.getByText('复制链接')).toBeTruthy();
  });
});
