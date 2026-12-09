import { describe, expect, it } from 'vitest';
import { BUILTIN_FIELD_ACTIONS, createActionRegistry, createResultCache } from './registry';

describe('ActionRegistry', () => {
  it('FIELD 作用域返回内置动作', () => {
    const r = createActionRegistry();
    expect(r.list('FIELD', { route: '/enterprise/any' }).map((a) => a.id)).toContain('polish');
    expect(r.list('FIELD', { route: '/enterprise/any' }).map((a) => a.id).sort()).toEqual(['condense', 'continue', 'expand', 'polish', 'tone', 'translate']);
  });

  it('SELECTION 作用域返回全部 5 个内置动作', () => {
    const r = createActionRegistry();
    expect(r.list('SELECTION', { route: '/x' }).map((a) => a.id).sort()).toEqual(['ask', 'explain', 'rewrite', 'summarize', 'translate']);
  });

  it('mergeConfig 后命中的 route*+field 追加专有动作，未命中原样', () => {
    const r = createActionRegistry();
    r.mergeConfig({ fields: [{ route: '/enterprise/customers*', field: 'followup-note',
      actions: [{ id: 'agent:followup-coach', label: '生成跟进建议' }] }] });
    const withExtra = r.list('FIELD', { route: '/enterprise/customers', field: 'followup-note' });
    const withoutExtra = r.list('FIELD', { route: '/enterprise/customers', field: 'other' });
    expect(withExtra.some((a) => a.id === 'agent:followup-coach')).toBe(true);
    expect(withoutExtra.some((a) => a.id === 'agent:followup-coach')).toBe(false);
  });

  it('register 可注入自定义动作且 FIELD 圆点只出 FIELD 作用域', () => {
    const r = createActionRegistry();
    r.register({ id: 'ask-page', label: '对本页提问', scope: 'PAGE' });
    expect(r.list('FIELD', { route: '/x' }).some((a) => a.id === 'ask-page')).toBe(false);
  });

  it('BUILTIN_FIELD_ACTIONS 含 tone 且带 tones chips', () => {
    const tone = BUILTIN_FIELD_ACTIONS.find((a) => a.id === 'tone');
    expect(tone?.tones).toEqual(['正式', '轻松', '友好', '直接', '自信']);
  });
});

describe('createResultCache', () => {
  it('get/set 基本读写', () => {
    const c = createResultCache();
    expect(c.get('k')).toBeUndefined();
    c.set('k', 'v'); expect(c.get('k')).toBe('v');
  });
});
