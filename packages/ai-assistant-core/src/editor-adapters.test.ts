// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { resolveAdapter, setNativeValue } from './editor-adapters';

describe('resolveAdapter', () => {
  it('textarea → standard；有选区时取选区', () => {
    const ta = document.createElement('textarea');
    ta.value = 'hello world';
    ta.selectionStart = 0; ta.selectionEnd = 5;
    const a = resolveAdapter(ta);
    expect(a.id).toBe('standard');
    expect(a.getText(ta)).toEqual({ text: 'hello', isSelection: true, fullText: false });
  });

  it('contenteditable → richText；取词走 Selection', () => {
    const div = document.createElement('div');
    div.contentEditable = 'true';
    div.textContent = '富文本内容';
    document.body.appendChild(div);
    const a = resolveAdapter(div);
    expect(a.id).toBe('richText');
    expect(a.getText(div)).toEqual({ text: '富文本内容', isSelection: false, fullText: true });
  });

  it('普通渲染元素 → staticText 且无 applyReplace（只读）', () => {
    const p = document.createElement('p');
    const a = resolveAdapter(p);
    expect(a.id).toBe('staticText');
    expect(a.applyReplace).toBeUndefined();
  });
});

describe('standard.applyReplace', () => {
  it('选区替换只动选区，派发 input 事件', () => {
    const ta = document.createElement('textarea');
    ta.value = 'keep-start replace keep-end';
    ta.selectionStart = 11; ta.selectionEnd = 18;
    const events: Array<string> = [];
    ta.addEventListener('input', () => events.push('input'));
    const ok = resolveAdapter(ta).applyReplace!(ta, false, 'changed');
    expect(ok).toBe(true);
    expect(ta.value).toBe('keep-start changed keep-end');
    expect(events).toEqual(['input']);
  });
});

describe('setNativeValue', () => {
  it('经原型 setter 写值，React value tracker 不拦截', () => {
    const ta = document.createElement('textarea');
    setNativeValue(ta, '原生写入');
    expect(ta.value).toBe('原生写入');
  });
});
