// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiAssistantProvider } from './provider';
import { AiFieldDot } from './field-dot';

// cache 无 DI 注入口（Provider 内部 createResultCache）——mock core 的工厂，
// 让 Provider 拿到的就是带 spy 的实例；其余导出原样透传，invoke 仍走真实 readSseStream 链路
const { cacheSet } = vi.hoisted(() => ({ cacheSet: vi.fn() }));
vi.mock('@zhenbei/unilibs-ai-assistant-core', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, createResultCache: () => ({ get: () => undefined, set: cacheSet }) };
});

function sseResponse(text: string): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(c) { c.enqueue(new TextEncoder().encode(`data: ${text}\n\n`)); c.close(); },
  });
  return new Response(stream, { status: 200 });
}

function setup(invoke = vi.fn().mockResolvedValue(sseResponse('润色结果'))) {
  return render(
    <AiAssistantProvider enabled invoke={invoke}>
      <AiFieldDot />
      <textarea data-ai-field='article-body' defaultValue='原始文案' />
    </AiAssistantProvider>,
  );
}

describe('AiFieldDot', () => {
  it('hover textarea 出现圆点，点击圆点出现动作菜单', async () => {
    setup();
    const ta = document.querySelector('textarea')!;
    await act(() => { fireEvent.mouseOver(ta); });
    const dot = await screen.findByRole('button', { name: /AI/i });
    expect(dot).toBeTruthy();
    fireEvent.click(dot);
    await waitFor(() => expect(screen.getByText('润色')).toBeTruthy());
  });

  it('点动作发起 invoke 并以选区语义组请求', async () => {
    const invoke = vi.fn().mockResolvedValue(sseResponse('改写结果'));
    setup(invoke);
    const ta = document.querySelector('textarea')!;
    ta.selectionStart = 0; ta.selectionEnd = 2; // 选「原始」
    await act(() => { fireEvent.mouseOver(ta); });
    fireEvent.click(await screen.findByRole('button', { name: /AI/i }));
    fireEvent.click(await screen.findByText('润色'));
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    expect(invoke.mock.calls[0][0]).toMatchObject({ action: 'polish', scope: 'FIELD', text: '原始' });
  });

  it('点替换后经 native setter 回写全文', async () => {
    setup();
    const ta = document.querySelector('textarea')! as HTMLTextAreaElement;
    await act(() => { fireEvent.mouseOver(ta); });
    fireEvent.click(await screen.findByRole('button', { name: /AI/i }));
    fireEvent.click(await screen.findByText('润色'));
    // antd 对两字中文按钮自动插空格（替 换），且 disabled 时 onClick 被吞——先等流完成按钮可用
    const replace = (await screen.findByRole('button', { name: /替\s*换/ })) as HTMLButtonElement;
    await waitFor(() => expect(replace.disabled).toBe(false));
    fireEvent.click(replace);
    await waitFor(() => expect(ta.value).toBe('润色结果'));
  });

  it('enabled=false 时全树不渲染任何浮层', async () => {
    render(
      <AiAssistantProvider enabled={false} invoke={vi.fn()}>
        <AiFieldDot />
        <textarea data-ai-field='x' defaultValue='y' />
      </AiAssistantProvider>,
    );
    const ta = document.querySelector('textarea')!;
    await act(() => { fireEvent.mouseOver(ta); fireEvent.focusIn(ta); });
    expect(screen.queryByRole('button', { name: /AI/i })).toBeNull();
    expect(screen.queryByText('润色')).toBeNull();
  });
});

describe('AiFieldDot 缓存写入', () => {
  beforeEach(() => { cacheSet.mockClear(); });

  it('非创造性动作（translate）完成后按 action|text| 键写缓存', async () => {
    setup(vi.fn().mockResolvedValue(sseResponse('翻译结果')));
    const ta = document.querySelector('textarea')!;
    await act(() => { fireEvent.mouseOver(ta); });
    fireEvent.click(await screen.findByRole('button', { name: /AI/i }));
    fireEvent.click(await screen.findByText('翻译'));
    // 无选区 → originalText 为整段原文，缓存键 action|text|（input 槽恒空）
    await waitFor(() => expect(cacheSet).toHaveBeenCalledWith('translate|原始文案|', '翻译结果'));
  });

  it('创造性动作（polish）完成后不写缓存', async () => {
    setup(vi.fn().mockResolvedValue(sseResponse('润色结果')));
    const ta = document.querySelector('textarea')!;
    await act(() => { fireEvent.mouseOver(ta); });
    fireEvent.click(await screen.findByRole('button', { name: /AI/i }));
    fireEvent.click(await screen.findByText('润色'));
    // 等流真正完成（替换按钮可用），再刷一遍 microtask 让缓存 effect 落定，断言未写入
    const replace = (await screen.findByRole('button', { name: /替\s*换/ })) as HTMLButtonElement;
    await waitFor(() => expect(replace.disabled).toBe(false));
    await act(async () => { await Promise.resolve(); });
    expect(cacheSet).not.toHaveBeenCalled();
  });
});
