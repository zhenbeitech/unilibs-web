// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { extractPageContext, startFieldScanner } from './observers';

describe('startFieldScanner', () => {
  it('扫描 textarea/contenteditable，携带 data-ai-field，跳过排除项', () => {
    const added: Array<string> = [];
    const ta = document.createElement('textarea');
    ta.setAttribute('data-ai-field', 'article-body');
    const bad = document.createElement('textarea');
    bad.className = 'ai-ignore';
    const input = document.createElement('input');
    document.body.append(ta, bad, input);
    const scanner = startFieldScanner({
      onTargetAdded: (t) => added.push(t.aiField ?? ''),
      onTargetRemoved: () => {},
      excluded: (el) => el.classList.contains('ai-ignore'),
    });
    expect(added).toEqual(['article-body']);
    scanner.stop();
  });

  it('动态插入的 textarea 会收到 onTargetAdded', async () => {
    const added: Array<HTMLElement> = [];
    const scanner = startFieldScanner({ onTargetAdded: (t) => added.push(t.element), onTargetRemoved: () => {} });
    const late = document.createElement('textarea');
    document.body.appendChild(late);
    await new Promise((r) => setTimeout(r, 20)); // MutationObserver 微任务/宏任务落定
    expect(added).toContain(late);
    scanner.stop();
  });
});

describe('extractPageContext', () => {
  it('剔除噪音节点并截断 4000 字', () => {
    document.body.innerHTML = '<nav>导航</nav><main>正文</main>';
    expect(extractPageContext(document).text).toBe('正文');
    document.body.innerHTML = `<main>${'长'.repeat(5000)}</main>`;
    expect(extractPageContext(document).text.length).toBeLessThanOrEqual(4001); // 4000 + '...'
  });
});
