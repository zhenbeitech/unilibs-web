// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiAssistantProvider } from './provider';
import { AiCommandPalette } from './command-palette';

// 跨用例残留的 document 选区会让下一用例的「无选区」前提失效，统一清掉。
// 另：antd Modal 开合的 CSSMotion 延迟更新（rAF 级）会落进下一个用例的 act 外——
// 每用例收尾在 act 内等一拍吸收掉，保持套件 stderr 与基线一致零告警
afterEach(async () => {
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  document.getSelection()?.removeAllRanges();
});

// 组件自有开合信号（Modal 外的 hidden span）：rc-dialog 关闭后冻结内容子树渲染，
// 面板内元素属性不可作开合断言——jsdom 动画终态不可依赖（T10 先例的变体）
const openSignal = () =>
  document.querySelector('span[data-palette-open]')?.getAttribute('data-palette-open');

const mount = (children?: React.ReactNode, onAsk?: (q: string) => void) =>
  render(
    <AiAssistantProvider enabled invoke={vi.fn()}>
      <AiCommandPalette onAsk={onAsk} />
      {children}
    </AiAssistantProvider>,
  );

const key = (init: KeyboardEventInit) =>
  fireEvent(document, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));

const cmdK = () => key({ key: 'k', metaKey: true });

// 不 wipe document.body（理由见 page-ball.test）：antd Modal 也 portal 到 body
describe('AiCommandPalette', () => {
  it('Cmd+K 打开面板并列出动作；输入过滤后回车触发随手问（brief Step 1）', async () => {
    const onAsk = vi.fn();
    mount(undefined, onAsk);
    cmdK();
    expect(await screen.findByPlaceholderText(/搜索动作|提问/)).toBeTruthy();
    const input = screen.getByPlaceholderText(/搜索动作|提问/);
    fireEvent.change(input, { target: { value: '帮我总结本页' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAsk).toHaveBeenCalledWith('帮我总结本页');
  });

  it('动作列出 registry 全量（FIELD+SELECTION 合并去重 by id：翻译只出现一次）', async () => {
    mount();
    cmdK();
    await screen.findByPlaceholderText(/搜索动作/);
    for (const label of [/润色/, /扩写/, /缩写/, /继续写/, /改语气/, /解释/, /总结/, /改写/, /针对此段提问/]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    // FIELD translate 与 SELECTION translate 同 id：去重保留先列出的 FIELD 条目
    expect(screen.getAllByText(/翻译/)).toHaveLength(1);
  });

  it('无宿主上下文时动作置灰禁用并提示；聚焦字段宿主后 FIELD 类转为可用', async () => {
    // 无宿主：全部禁用（不变量③）+ 常驻提示
    const view = mount();
    cmdK();
    await screen.findByPlaceholderText(/搜索动作/);
    expect(screen.getByText(/润色/).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText(/解释/).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('请先聚焦输入框或选中文本')).toBeTruthy();
    view.unmount();
    // 聚焦字段宿主后开面板：FIELD 类可用（焦点快照取开面板瞬间，先于焦点移入面板输入框）。
    // 不复用同一面板做 Esc→重开循环：antd 关闭/重开离场动画的延迟更新会落在 act 外（stderr 噪音），
    // Esc/toggle 覆盖已在「Esc 关闭」用例
    render(
      <AiAssistantProvider enabled invoke={vi.fn()}>
        <textarea defaultValue='字段内容' />
        <AiCommandPalette />
      </AiAssistantProvider>,
    );
    (document.querySelector('textarea') as HTMLTextAreaElement).focus();
    cmdK();
    await screen.findByPlaceholderText(/搜索动作/);
    expect(screen.getByText(/润色/).getAttribute('aria-disabled')).toBe('false');
    expect(screen.getByText(/解释/).getAttribute('aria-disabled')).toBe('true'); // SELECTION 仍需选区
  });

  it('存在选区时 SELECTION 动作可用（FIELD 仍需聚焦宿主）；点可用动作收起面板', async () => {
    mount(<p id='p'>一段可划选的渲染文本</p>);
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('p')!);
    document.getSelection()?.addRange(range);
    cmdK();
    await screen.findByPlaceholderText(/搜索动作/);
    expect(screen.getByText(/解释/).getAttribute('aria-disabled')).toBe('false');
    expect(screen.getByText(/润色/).getAttribute('aria-disabled')).toBe('true');
    // 点可用动作：收起面板（引导提示经 App.useApp 的 message，无 <App> 测试环境下安全降级）
    fireEvent.click(screen.getByText(/解释/));
    expect(openSignal()).toBe('false');
  });

  it('Esc 关闭；Cmd/Ctrl+K 均可开（toggle 重开）；打开时焦点入输入框', async () => {
    mount();
    cmdK();
    const input = await screen.findByPlaceholderText(/搜索动作/);
    expect(openSignal()).toBe('true');
    expect(document.activeElement).toBe(input); // 不变量②：焦点入输入框
    fireEvent(document, new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(openSignal()).toBe('false');
    key({ key: 'k', ctrlKey: true });
    expect(openSignal()).toBe('true');
  });

  it('空输入回车不触发随手问，面板保持打开', async () => {
    const onAsk = vi.fn();
    mount(undefined, onAsk);
    cmdK();
    const input = await screen.findByPlaceholderText(/搜索动作/);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onAsk).not.toHaveBeenCalled();
    expect(openSignal()).toBe('true');
  });

  it('enabled=false：不渲染、不挂全局 keydown、onAsk 不触发（不变量①）', async () => {
    const onAsk = vi.fn();
    render(
      <AiAssistantProvider enabled={false} invoke={vi.fn()}>
        <AiCommandPalette onAsk={onAsk} />
      </AiAssistantProvider>,
    );
    cmdK();
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(screen.queryByPlaceholderText(/搜索动作/)).toBeNull();
    expect(onAsk).not.toHaveBeenCalled();
  });

  it('页面自身 Cmd+K 绑定已抢占（defaultPrevented）时让位，不打开面板（spec §4.4 冲突规则）', async () => {
    const preempt = (e: Event) => { if ((e as KeyboardEvent).key === 'k') e.preventDefault(); };
    document.addEventListener('keydown', preempt, true);
    try {
      mount();
      cmdK();
      await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
      expect(screen.queryByPlaceholderText(/搜索动作/)).toBeNull();
    } finally {
      document.removeEventListener('keydown', preempt, true);
    }
  });
});
