/**
 * QueryFilter 纯模型（2026-10-13 自家族 console 客户 Filter Bar 校验/计数上移泛化）：
 * 计数、空值判、半填警告、空行剔除。应用语义（spec 2026-10-13 §二.6）：
 * 占位行与空值行在「应用筛选」时忽略（填哪行筛哪行），只有部分填写才阻断。
 */

import type { Field, RuleGroupType, RuleType } from 'react-querybuilder';

/** react-querybuilder 的字段/条件占位符惯例（业务侧同值）。 */
export const QUERY_FILTER_FIELD_PLACEHOLDER = '__field__';
export const QUERY_FILTER_OPERATOR_PLACEHOLDER = '__operator__';

type QueryNode = RuleGroupType | RuleType;

function isGroup(node: QueryNode): node is RuleGroupType {
  return 'rules' in node;
}

/** 空组工厂。 */
export function emptyRuleGroup(): RuleGroupType {
  return { combinator: 'and', rules: [] };
}

/** 草稿条件数（叶计，跨嵌套组）。 */
export function countRuleLeaves(query: RuleGroupType): number {
  let count = 0;
  const visit = (node: QueryNode): void => {
    if (isGroup(node)) {
      node.rules.forEach(visit);
      return;
    }
    count += 1;
  };
  visit(query);
  return count;
}

/** 组内是否至少一条节点（含嵌套组，不判有效性）。 */
export function hasAnyRule(query: RuleGroupType): boolean {
  return countRuleLeaves(query) > 0;
}

/** 空值：undefined/null/''/空数组/两端全空的二元组/数组内全空元素。 */
export function isEmptyRuleValue(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (Array.isArray(value)) return value.every((item) => isEmptyRuleValue(item));
  return false;
}

/** 部分填写：数组部分有值部分为空（between 恰填一端是主要形态）。 */
export function hasPartialRuleValue(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  const filled = value.map((item) => !isEmptyRuleValue(item));
  return filled.some(Boolean) && filled.some((item) => !item);
}

function isPlaceholderRow(rule: RuleType): boolean {
  return rule.field === QUERY_FILTER_FIELD_PLACEHOLDER || rule.operator === QUERY_FILTER_OPERATOR_PLACEHOLDER;
}

function isUnaryOperator(rule: RuleType, fields: Array<Field>): boolean {
  const definition = fields.find((field) => field.name === rule.field);
  // Field.operators 在 8.x 类型上是宽松联合，运行时业务面恒为数组
  const operators = (definition?.operators ?? []) as unknown as Array<{ name: string; arity?: string }>;
  return operators.some((operator) => operator.name === rule.operator && operator.arity === 'unary');
}

/** 校验语义：第一条「部分填写」规则的警告文案；占位行与空值行忽略不警告。 */
export function findFirstIncompleteRule(query: RuleGroupType, fields: Array<Field>): string | null {
  const visit = (node: QueryNode): string | null => {
    if (isGroup(node)) {
      for (const child of node.rules) {
        const found = visit(child);
        if (found) return found;
      }
      return null;
    }
    if (isPlaceholderRow(node) || isEmptyRuleValue(node.value)) return null;
    if (hasPartialRuleValue(node.value)) {
      const label = fields.find((field) => field.name === node.field)?.label ?? String(node.field);
      return `请完整填写「${label}」的筛选值`;
    }
    return null;
  };
  return visit(query);
}

/** 规则是否可参与应用：非占位行，且（一元操作符 或 值非空）。 */
export function isParticipatingRule(rule: RuleType, fields: Array<Field>): boolean {
  if (isPlaceholderRow(rule)) return false;
  return isUnaryOperator(rule, fields) || !isEmptyRuleValue(rule.value);
}

/** 递归剔除忽略行；剔空的子组连组剔除；根组恒保留形状（combinator 原样）。 */
export function stripEmptyRules(query: RuleGroupType, fields: Array<Field>): RuleGroupType {
  const rules: Array<RuleGroupType | RuleType> = [];
  for (const node of query.rules) {
    if (isGroup(node)) {
      const stripped = stripEmptyRules(node, fields);
      if (stripped.rules.length) rules.push(stripped);
      continue;
    }
    if (isParticipatingRule(node, fields)) rules.push(node);
  }
  return { ...query, rules };
}
