import { describe, expect, it } from 'vitest';
import { diffWords } from './diff';

describe('diffWords', () => {
  it('原文为空 → 单个 ins', () => {
    expect(diffWords('', '新内容')).toEqual([{ text: '新内容', type: 'ins' }]);
  });
  it('完全一致 → 全 same', () => {
    expect(diffWords('a b c', 'a b c').every((t) => t.type === 'same')).toBe(true);
  });
  it('局部替换 → del+ins 共存', () => {
    const out = diffWords('今天 开会 讨论', '今天 开会 复盘');
    expect(out.some((t) => t.type === 'del' && t.text === '讨论')).toBe(true);
    expect(out.some((t) => t.type === 'ins' && t.text === '复盘')).toBe(true);
  });
  it('整段重写（词数差 > 80%）→ 单个 ins', () => {
    const out = diffWords('一 二 三', '完全不同的另外一句话还有更多词');
    expect(out).toEqual([{ text: '完全不同的另外一句话还有更多词', type: 'ins' }]);
  });
  it('换行保留', () => {
    const out = diffWords('第一行', '第一行\n第二行');
    expect(out.map((t) => t.text).join('')).toContain('\n');
  });
});
