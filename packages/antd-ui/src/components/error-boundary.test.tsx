import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AsyncErrorBoundary, ErrorBoundary, logError, useErrorBoundary } from './error-boundary';

function Boom({ message = 'boom' }: { message?: string }) {
  throw new Error(message);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('无错误时透传 children', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <div>ok-content</div>
      </ErrorBoundary>,
    );

    expect(screen.getByText('ok-content')).toBeDefined();
  });

  it('渲染错误触发默认降级 UI（标题 + 刷新/返回按钮）', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByText('页面出错了')).toBeDefined();
    // antd 带图标 Button 的可访问名含图标 label（"reload 刷新页面"），用正则匹配
    expect(screen.getByRole('button', { name: /刷新页面/ })).toBeDefined();
    expect(screen.getByRole('button', { name: '返回上一页' })).toBeDefined();
  });

  it('自定义 fallback 优先于默认降级 UI', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<div>custom-fallback</div>}>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByText('custom-fallback')).toBeDefined();
    expect(screen.queryByText('页面出错了')).toBeNull();
  });

  it('返回上一页重置错误状态（恢复 children 渲染）', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = false;
    function Conditional() {
      if (shouldThrow) throw new Error('conditional boom');
      return <div>calm-content</div>;
    }

    const { rerender } = render(
      <ErrorBoundary>
        <Conditional />
      </ErrorBoundary>,
    );
    expect(screen.getByText('calm-content')).toBeDefined();

    shouldThrow = true;
    rerender(
      <ErrorBoundary>
        <Conditional />
      </ErrorBoundary>,
    );
    expect(screen.getByText('页面出错了')).toBeDefined();

    // 恢复条件后再点「返回上一页」，边界重置后 children 正常渲染
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: '返回上一页' }));
    expect(screen.getByText('calm-content')).toBeDefined();
  });

  it('onError 旁路回调在捕获时被调用', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Boom message='side-effect' />
      </ErrorBoundary>,
    );

    expect(onError).toHaveBeenCalledTimes(1);
    const error = onError.mock.calls[0]?.[0];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe('side-effect');
  });

  it('useErrorBoundary 抛出的错误同样触发边界', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Thrower() {
      const { throwError } = useErrorBoundary();
      return <button onClick={() => throwError(new Error('hook boom'))}>throw</button>;
    }

    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'throw' }));

    expect(screen.getByText('页面出错了')).toBeDefined();
  });

  it('AsyncErrorBoundary 在无错误时透传 children（Suspense 语义）', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <AsyncErrorBoundary>
        <div>lazy-content</div>
      </AsyncErrorBoundary>,
    );

    expect(screen.getByText('lazy-content')).toBeDefined();
  });

  it('logError 输出结构化错误日志', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logError(new Error('logged'), { context: '测试' });

    expect(errorSpy).toHaveBeenCalledWith(
      '[ErrorLogger]',
      expect.objectContaining({ message: 'logged', context: { context: '测试' } }),
    );
  });
});
