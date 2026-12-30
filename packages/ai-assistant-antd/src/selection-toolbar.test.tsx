// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AiAssistantProvider } from './provider';
import { AiSelectionToolbar, selectionIgnored } from './selection-toolbar';

function sse(text: string): Response {
  const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new TextEncoder().encode(`data: ${text}\n\n`)); c.close(); } });
  return new Response(stream, { status: 200 });
}

// mockImplementation 每次调用产新 Response：ReadableStream 只能读一次，mockResolvedValue
// 复用同一 Response 会在第二次请求时抛 body already read
const invokeOk = (text: string) => vi.fn().mockImplementation(() => Promise.resolve(sse(text)));

/** 划选元素全文并派发 selectionchange（document 级监听 + 200ms 防抖）。 */
async function selectAllAndDispatch(el: Element): Promise<void> {
  document.getSelection()?.removeAllRanges(); // 清掉上一用例遗留的 document 选区
  const range = document.createRange();
  range.selectNodeContents(el);
  document.getSelection()?.addRange(range);
  await act(() => { document.dispatchEvent(new Event('selectionchange')); });
}

/** 等过 startSelectionWatcher 的 200ms 防抖。 */
const pastDebounce = () => act(async () => { await new Promise((r) => setTimeout(r, 260)); });

describe('AiSelectionToolbar', () => {
  it('选中渲染文本出现工具条；点「解释」发 SELECTION 请求', async () => {
    const invoke = invokeOk('解释内容');
    render(
      <AiAssistantProvider enabled invoke={invoke}>
        <AiSelectionToolbar />
        <p id='p'>这是客户对话记录的一段文本</p>
      </AiAssistantProvider>,
    );
    await selectAllAndDispatch(document.getElementById('p')!);
    const btn = await screen.findByRole('button', { name: '解释' });
    fireEvent.click(btn);
    await waitFor(() => expect(invoke).toHaveBeenCalled());
    expect(invoke.mock.calls[0][0]).toMatchObject({ action: 'explain', scope: 'SELECTION', text: expect.stringContaining('客户对话') });
  });

  it('textarea 内选区不显示工具条（交给字段圆点）', async () => {
    render(
      <AiAssistantProvider enabled invoke={vi.fn()}>
        <AiSelectionToolbar />
        <textarea defaultValue='编辑器里的内容' />
      </AiAssistantProvider>,
    );
    const ta = document.querySelector('textarea')!;
    ta.focus();
    ta.setSelectionRange(0, 3);
    document.getSelection()?.removeAllRanges(); // textarea 内部选区不进 document selection
    await act(() => { document.dispatchEvent(new Event('selectionchange')); });
    await pastDebounce();
    expect(screen.queryByRole('button', { name: '解释' })).toBeNull();
  });

  it('contenteditable 宿主内选区不显示工具条（resolveAdapter ≠ staticText 则不显示）', async () => {
    const invoke = invokeOk('不应被调用');
    render(
      <AiAssistantProvider enabled invoke={invoke}>
        <AiSelectionToolbar />
        <div id='ce' contentEditable>富文本编辑器里的可选中文字</div>
      </AiAssistantProvider>,
    );
    // document selection 真实落在 contenteditable 内：watcher 会带着非空 text 回调，
    // 工具条仍必须靠 resolveAdapter 判定隐藏——这才是不变量①的锁定路径
    await selectAllAndDispatch(document.getElementById('ce')!);
    await pastDebounce();
    expect(screen.queryByRole('button', { name: '解释' })).toBeNull();
  });

  it('结果卡 canApply=false：无替换/插入；追问（补充要求）input 进请求且 text 仍为选区', async () => {
    const invoke = invokeOk('第一次解释');
    render(
      <AiAssistantProvider enabled invoke={invoke}>
        <AiSelectionToolbar />
        <p id='p'>这是客户对话记录的一段文本</p>
      </AiAssistantProvider>,
    );
    await selectAllAndDispatch(document.getElementById('p')!);
    fireEvent.click(await screen.findByRole('button', { name: '解释' }));
    await screen.findByText('AI 解释'); // 面板已开
    expect(screen.queryByRole('button', { name: /替\s*换/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /插\s*入/ })).toBeNull();
    fireEvent.change(screen.getByPlaceholderText('补充要求，回车重新生成'), { target: { value: '更详细一些' } });
    fireEvent.click(screen.getByRole('button', { name: /生\s*成/ })); // antd 两字中文按钮自动插空格
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(2));
    expect(invoke.mock.calls[0][0]).toMatchObject({ action: 'explain' }); // 首击动作不变
    // 追问固定走 ask 动作（spec §4.2）：不重放点按动作，text 仍为选区、input 为补充要求
    expect(invoke.mock.calls[1][0]).toMatchObject({
      action: 'ask', scope: 'SELECTION', input: '更详细一些', text: expect.stringContaining('客户对话'),
    });
  });

  it('enabled=false 不渲染工具条、不挂 watcher', async () => {
    const invoke = invokeOk('不应被调用');
    render(
      <AiAssistantProvider enabled={false} invoke={invoke}>
        <AiSelectionToolbar />
        <p id='p'>这是客户对话记录的一段文本</p>
      </AiAssistantProvider>,
    );
    await selectAllAndDispatch(document.getElementById('p')!);
    await pastDebounce();
    expect(screen.queryByRole('button', { name: '解释' })).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('点击页面空白即隐藏工具条与结果面板', async () => {
    const invoke = invokeOk('解释内容');
    render(
      <AiAssistantProvider enabled invoke={invoke}>
        <AiSelectionToolbar />
        <p id='p'>这是客户对话记录的一段文本</p>
      </AiAssistantProvider>,
    );
    await selectAllAndDispatch(document.getElementById('p')!);
    fireEvent.click(await screen.findByRole('button', { name: '解释' }));
    await screen.findByText('AI 解释'); // 等面板完整开启
    fireEvent.pointerDown(document.body); // 空白处按下：收起工具条 + 关面板
    expect(screen.queryByRole('button', { name: '解释' })).toBeNull(); // 工具条即时收起
    // 面板关闭（open=false）由 antd 以离场动画表达；关闭终态的 DOM 呈现（hidden 类/卸载）
    // 属 antd 内部实现，jsdom 下依赖动画事件时序、跨用例不稳定——这里锁定语义：
    // open 已翻转（离场动画启动）+ 工具条按钮已卸载
    expect(document.querySelector('.ant-popover')!.className).toContain('ant-zoom-big-leave');
  });
});

describe('selectionIgnored（AI 弹窗内选区不再注入工具条）', () => {
  it('<input> 内的选区被忽略（core 适配器不认 input，须按 DOM 语义判）', () => {
    render(
      <div>
        <input id='q' defaultValue='AI 弹窗补充要求里的文本' />
        <p id='plain'>普通渲染文本</p>
      </div>,
    );
    const input = document.getElementById('q')!;
    // Chrome 把 input 内选区投影到 document selection：anchorNode 即 input 元素本身
    act(() => {
      const range = document.createRange();
      range.selectNodeContents(input);
      document.getSelection()?.removeAllRanges();
      document.getSelection()?.addRange(range);
    });
    expect(selectionIgnored(null)).toBe(true);

    const p = document.getElementById('plain')!;
    act(() => {
      const range = document.createRange();
      range.selectNodeContents(p);
      document.getSelection()?.removeAllRanges();
      document.getSelection()?.addRange(range);
    });
    expect(selectionIgnored(null)).toBe(false);
  });

  it('AI 自身浮层（engine 容器）内的选区被忽略', () => {
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    const label = document.createElement('span');
    label.textContent = '面板文案';
    layer.appendChild(label);
    try {
      act(() => {
        const range = document.createRange();
        range.selectNodeContents(label);
        document.getSelection()?.removeAllRanges();
        document.getSelection()?.addRange(range);
      });
      expect(selectionIgnored(layer)).toBe(true);
      expect(selectionIgnored(null)).toBe(false); // 同一选区，不在浮层内则不忽略
    } finally {
      layer.remove();
      document.getSelection()?.removeAllRanges();
    }
  });
});

describe('selectionIgnored（跨面 data-ai-overlay 识别）', () => {
  it('选区在其他注入面的 engine 容器（data-ai-overlay）内也被忽略', () => {
    // 字段圆点菜单在自己的 engine 容器里，不是工具条的 layer——只能靠属性识别
    const dotLayer = document.createElement('div');
    dotLayer.setAttribute('data-ai-overlay', '');
    document.body.appendChild(dotLayer);
    const menuText = document.createElement('span');
    menuText.textContent = '圆点菜单文案';
    dotLayer.appendChild(menuText);
    try {
      act(() => {
        const range = document.createRange();
        range.selectNodeContents(menuText);
        document.getSelection()?.removeAllRanges();
        document.getSelection()?.addRange(range);
      });
      expect(selectionIgnored(null)).toBe(true);
    } finally {
      dotLayer.remove();
      document.getSelection()?.removeAllRanges();
    }

    // 无标记的普通容器不误伤
    const plainLayer = document.createElement('div');
    document.body.appendChild(plainLayer);
    const plainText = document.createElement('span');
    plainText.textContent = '普通浮层文案';
    plainLayer.appendChild(plainText);
    try {
      act(() => {
        const range = document.createRange();
        range.selectNodeContents(plainText);
        document.getSelection()?.removeAllRanges();
        document.getSelection()?.addRange(range);
      });
      expect(selectionIgnored(null)).toBe(false);
    } finally {
      plainLayer.remove();
      document.getSelection()?.removeAllRanges();
    }
  });
});
