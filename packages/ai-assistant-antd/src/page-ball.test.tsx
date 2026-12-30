// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiAssistantProvider } from './provider';
import { AiPageBall } from './page-ball';
import { registerPageContext } from './page-context';
import type { AiInvokeAdapter } from '@zhenbei/unilibs-ai-assistant-core';

function sse(text: string): Response {
  const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new TextEncoder().encode(`data: ${text}\n\n`)); c.close(); } });
  return new Response(stream, { status: 200 });
}

// mockImplementation 每次调用产新 Response：ReadableStream 只能读一次（T10 同款注释）
const invokeOk = (text: string) => vi.fn().mockImplementation(() => Promise.resolve(sse(text)));

const mount = (invoke: AiInvokeAdapter, enabled = true, children?: React.ReactNode) =>
  render(
    <AiAssistantProvider enabled={enabled} invoke={invoke}>
      <AiPageBall />
      {children}
    </AiAssistantProvider>,
  );

const ball = () => screen.getByRole('button', { name: '对本页提问' });

const askVia = (input: HTMLElement, question: string) => {
  fireEvent.change(input, { target: { value: question } });
  fireEvent.keyDown(input, { key: 'Enter' });
};

// 不 wipe document.body：球与 antd Drawer 都 portal 到 body，直接清空会让 cleanup 的
// 卸载踩不到自己的节点（NotFoundError）；跨用例残留由 RTL cleanup 正常卸载化解
afterEach(async () => {
  // antd Drawer 开合的 CSSMotion 延迟更新（rAF 级）会落进下一用例的 act 外——
  // 每用例收尾在 act 内等一拍吸收掉，保持套件 stderr 与基线一致零告警
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  document.title = '';
});

describe('AiPageBall', () => {
  it('注册采集器后提问携带结构化上下文；多轮渲染问答', async () => {
    const invoke = vi.fn().mockResolvedValue(sse('回答内容'));
    const un = registerPageContext('customer-detail', () => ({ customerName: '张三', stage: '跟进中' }));
    render(<AiAssistantProvider enabled invoke={invoke}><AiPageBall /></AiAssistantProvider>);
    fireEvent.click(screen.getByRole('button', { name: /对本页提问|AI/i }));
    const input = await screen.findByPlaceholderText(/提问/);
    fireEvent.change(input, { target: { value: '这个客户什么阶段？' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    expect(invoke.mock.calls[0][0]).toMatchObject({
      action: 'ask', scope: 'PAGE', pageKey: 'customer-detail',
      business: { customerName: '张三', stage: '跟进中' },
    });
    await waitFor(() => expect(screen.getByText('回答内容')).toBeTruthy());
    un();
  });

  it('未注册采集器降级降噪页面提取：pageKey null、business 带 title+summary', async () => {
    const invoke = invokeOk('降级回答');
    document.title = '客户列表';
    // 页面正文作为 Provider 子节点渲染（不动 body.innerHTML，理由见 afterEach）
    mount(invoke, true, <main>页面正文内容</main>);
    fireEvent.click(ball());
    await askVia(await screen.findByPlaceholderText(/提问/), '这页讲了什么？');
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    expect(invoke.mock.calls[0][0]).toMatchObject({
      action: 'ask', scope: 'PAGE', pageKey: null, text: null, input: '这页讲了什么？',
      business: { title: '客户列表', summary: expect.stringContaining('页面正文内容') },
    });
  });

  it('enabled=false 不渲染球、不发起请求', () => {
    const invoke = invokeOk('不应被调用');
    mount(invoke, false);
    expect(screen.queryByRole('button', { name: /对本页提问|AI/i })).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('球可开合 Drawer：再点球收起并中断进行中的流（不变量⑤ + 关面板即 abort）', async () => {
    const signals: Array<AbortSignal> = [];
    // 永不完成的流：invoke 挂起 promise，只暴露 signal 供断言（provider.test 同款挂起写法）
    const invoke = vi.fn().mockImplementation((_req: unknown, opts?: { signal?: AbortSignal }) => {
      if (opts?.signal) signals.push(opts.signal);
      return new Promise<Response>(() => {});
    });
    mount(invoke);
    fireEvent.click(ball());
    await askVia(await screen.findByPlaceholderText(/提问/), '挂着的问题');
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    expect(ball().getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(ball());
    expect(signals[0]?.aborted).toBe(true);
    expect(ball().getAttribute('aria-expanded')).toBe('false');
  });

  // T11 评审 carry-forward：externalAsk 消费方 must-guard 不变量① + StrictMode nonce 去重
  it('externalAsk：enabled=false 不发起；同 nonce 重渲染不重复；nonce 变化才再发起', async () => {
    const invoke = vi.fn().mockImplementation(() => new Promise<Response>(() => {}));
    const tree = (enabled: boolean, nonce: number, question: string) => (
      <AiAssistantProvider enabled={enabled} invoke={invoke}>
        <AiPageBall externalAsk={{ question, nonce }} />
      </AiAssistantProvider>
    );
    const view = render(tree(false, 1, '第一问'));
    expect(invoke).not.toHaveBeenCalled(); // 不变量①：disabled 不响应 externalAsk
    view.rerender(tree(true, 1, '第一问'));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    expect(invoke.mock.calls[0][0]).toMatchObject({ action: 'ask', scope: 'PAGE', input: '第一问' });
    view.rerender(tree(true, 1, '第一问'));
    expect(invoke).toHaveBeenCalledTimes(1); // 同 nonce 不重复发起
    view.rerender(tree(true, 2, '第二问'));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(invoke.mock.calls[1][0]).toMatchObject({ action: 'ask', scope: 'PAGE', input: '第二问' });
  });

  it('StrictMode dev 双挂载 + 挂载即带 nonce：lastNonceRef 保证只发起一次', async () => {
    const invoke = vi.fn().mockImplementation(() => new Promise<Response>(() => {}));
    render(
      <StrictMode>
        <AiAssistantProvider enabled invoke={invoke}>
          <AiPageBall externalAsk={{ question: '挂载即问', nonce: 42 }} />
        </AiAssistantProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    // 留出第二次 effect 运行（若去重失效会在此窗口内再打请求）的时间；act 内等，避免
    // Drawer CSSMotion 的 rAF 更新落在 act 外告警
    await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});
