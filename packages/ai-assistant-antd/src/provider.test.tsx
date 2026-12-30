import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AiAssistantProvider, useAiAssistant, useAiStream } from './provider';
import type { ReactNode } from 'react';

function sseResponse(chunks: Array<string>): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(c) { for (const x of chunks) c.enqueue(new TextEncoder().encode(x)); c.close(); },
  });
  return new Response(stream, { status: 200 });
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <AiAssistantProvider enabled invoke={vi.fn().mockResolvedValue(sseResponse(['data: 你好\n\n']))}>
    {children}
  </AiAssistantProvider>
);

describe('AiAssistantProvider', () => {
  it('useAiAssistant 暴露 registry/runInvoke/cache，FIELD 动作可列出', () => {
    const { result } = renderHook(() => useAiAssistant(), { wrapper });
    expect(result.current.registry.list('FIELD', { route: '/x' }).length).toBeGreaterThan(0);
    expect(typeof result.current.runInvoke).toBe('function');
  });

  it('enabled=false 时 useAiAssistant.enabled 为 false', () => {
    const w = ({ children }: { children: ReactNode }) => (
      <AiAssistantProvider enabled={false} invoke={vi.fn()}>{children}</AiAssistantProvider>);
    const { result } = renderHook(() => useAiAssistant(), { wrapper: w });
    expect(result.current.enabled).toBe(false);
  });
});

describe('useAiStream', () => {
  it('start 流式累积 text，完成转 done', async () => {
    const { result } = renderHook(() => useAiStream(), { wrapper });
    await act(() => result.current.start({ action: 'polish', scope: 'FIELD', text: '原文' }));
    await waitFor(() => expect(result.current.status).toBe('done'));
    expect(result.current.text).toBe('你好');
  });

  it('abort 后回到 idle 且不再累积', () => {
    const { result } = renderHook(() => useAiStream(), { wrapper });
    result.current.abort();
    expect(result.current.status).toBe('idle');
  });

  it('在途流被主动 abort 时不算错误，回到 idle 且不再累积', async () => {
    // 永不结束的流：invoke 只挂起 promise，等 abort 触发 signal 后以 AbortError reject（fetch 语义）
    const hanging = vi.fn().mockImplementation((_req: unknown, opts?: { signal?: AbortSignal }) =>
      new Promise<Response>((_resolve, reject) => {
        opts?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      }));
    const w = ({ children }: { children: ReactNode }) => (
      <AiAssistantProvider enabled invoke={hanging}>{children}</AiAssistantProvider>);
    const { result } = renderHook(() => useAiStream(), { wrapper: w });
    let startPromise: Promise<void> | undefined;
    act(() => { startPromise = result.current.start({ action: 'polish', scope: 'FIELD', text: 'x' }); });
    expect(result.current.status).toBe('loading');
    act(() => { result.current.abort(); });
    await act(async () => { await startPromise?.catch(() => undefined); });
    expect(result.current.status).toBe('idle');
    expect(result.current.error).toBeNull();
    expect(hanging).toHaveBeenCalled();
  });
});
