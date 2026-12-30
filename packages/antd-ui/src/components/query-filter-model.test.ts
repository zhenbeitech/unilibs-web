import { describe, expect, it } from 'vitest';

import {
  countRuleLeaves,
  emptyRuleGroup,
  findFirstIncompleteRule,
  hasAnyRule,
  hasPartialRuleValue,
  isEmptyRuleValue,
  stripEmptyRules,
} from './query-filter-model';
import type { Field, RuleGroupType, RuleType } from 'react-querybuilder';

const FIELDS: Array<Field> = [
  { name: 'created_at', label: '创建时间', operators: [{ name: 'between', label: '介于', arity: 'binary' }, { name: 'is_empty', label: '为空', arity: 'unary' }] },
  { name: 'name', label: '客户名称', operators: [{ name: 'like', label: '包含' }] },
];

function rule(field: string, operator: string, value?: unknown): RuleType {
  return { id: `r-${Math.random().toString(36).slice(2)}`, field, operator, ...(value === undefined ? {} : { value }) };
}

function group(combinator: 'and' | 'or', rules: Array<RuleGroupType | RuleType>): RuleGroupType {
  return { id: `g-${Math.random().toString(36).slice(2)}`, combinator, rules };
}

describe('countRuleLeaves', () => {
  it('counts leaves across nested groups', () => {
    const query = group('and', [rule('name', 'like', 'a'), group('or', [rule('created_at', 'between', [1, 2]), rule('name', 'like', 'b')])]);
    expect(countRuleLeaves(query)).toBe(3);
  });

  it('returns zero for an empty group', () => {
    expect(countRuleLeaves(emptyRuleGroup())).toBe(0);
  });
});

describe('hasAnyRule', () => {
  it('detects empty and non-empty groups', () => {
    expect(hasAnyRule(emptyRuleGroup())).toBe(false);
    expect(hasAnyRule(group('and', [rule('name', 'like', '')]))).toBe(true);
  });
});

describe('isEmptyRuleValue', () => {
  it('treats undefined, null, empty string, empty array, all-empty pair and all-empty array as empty', () => {
    for (const value of [undefined, null, '', [], [null, null], ['', ''], [null, '']]) {
      expect(isEmptyRuleValue(value), JSON.stringify(value)).toBe(true);
    }
  });

  it('treats filled values as non-empty', () => {
    for (const value of ['x', 0, false, [1], ['a'], [1, 2]]) {
      expect(isEmptyRuleValue(value), JSON.stringify(value)).toBe(false);
    }
  });
});

describe('hasPartialRuleValue', () => {
  it('flags a between pair with exactly one end filled', () => {
    expect(hasPartialRuleValue([1, null])).toBe(true);
    expect(hasPartialRuleValue(['a', ''])).toBe(true);
  });

  it('does not flag fully empty or fully filled pairs', () => {
    expect(hasPartialRuleValue([null, null])).toBe(false);
    expect(hasPartialRuleValue([1, 2])).toBe(false);
  });

  it('flags mixed arrays but not uniform ones', () => {
    expect(hasPartialRuleValue(['a', ''])).toBe(true);
    expect(hasPartialRuleValue(['a', 'b'])).toBe(false);
    expect(hasPartialRuleValue([])).toBe(false);
  });
});

describe('findFirstIncompleteRule', () => {
  it('ignores placeholder rows and empty-value rows', () => {
    const query = group('and', [rule('__field__', '__operator__', ''), rule('name', 'like', ''), rule('created_at', 'between', [null, null])]);
    expect(findFirstIncompleteRule(query, FIELDS)).toBeNull();
  });

  it('returns the field label for a partially filled between', () => {
    const query = group('and', [rule('created_at', 'between', [1, null])]);
    expect(findFirstIncompleteRule(query, FIELDS)).toBe('请完整填写「创建时间」的筛选值');
  });

  it('finds partial values inside nested groups', () => {
    const query = group('and', [rule('name', 'like', 'a'), group('or', [rule('created_at', 'between', [null, 5])])]);
    expect(findFirstIncompleteRule(query, FIELDS)).toBe('请完整填写「创建时间」的筛选值');
  });
});

describe('stripEmptyRules', () => {
  it('drops placeholder rows and empty-value rows, keeps unary and filled rows', () => {
    const query = group('and', [
      rule('__field__', '__operator__', ''),
      rule('name', 'like', ''),
      rule('created_at', 'is_empty'),
      rule('name', 'like', '张'),
      rule('created_at', 'between', [1, 2]),
    ]);
    const stripped = stripEmptyRules(query, FIELDS);
    expect(stripped.rules).toHaveLength(3);
    expect(countRuleLeaves(stripped)).toBe(3);
  });

  it('removes subgroups left with no rules and keeps the root shape', () => {
    const query = group('and', [group('or', [rule('name', 'like', '')]), rule('name', 'like', '张')]);
    const stripped = stripEmptyRules(query, FIELDS);
    expect(stripped.combinator).toBe('and');
    expect(stripped.rules).toHaveLength(1);
    expect(countRuleLeaves(stripped)).toBe(1);
  });

  it('returns an empty root group when nothing participates', () => {
    const query = group('or', [rule('name', 'like', ''), rule('__field__', '__operator__', '')]);
    const stripped = stripEmptyRules(query, FIELDS);
    expect(stripped.combinator).toBe('or');
    expect(stripped.rules).toHaveLength(0);
  });
});
