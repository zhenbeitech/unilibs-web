/**
 * QueryFilter 可视化条件组编辑器（2026-10-13 自家族 console 客户 Filter Bar 逐字上移，
 * 原 CustomerFilterQueryEditor）：react-querybuilder + AntD 控件，且/或 Segmented、
 * 可搜索字段/值选择器、行删除钮、添加条件；mode 'page' 为设置页内嵌列头布局。
 */

import { AntDValueSelector, QueryBuilderAntD } from '@react-querybuilder/antd';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Segmented, Tooltip } from 'antd';
import { useMemo } from 'react';
import { QueryBuilder, generateID } from 'react-querybuilder';
import 'react-querybuilder/dist/query-builder.css';

import styles from './query-filter.module.css';
import type { AntDValueSelectorProps } from '@react-querybuilder/antd';
import type { ActionProps, Field, RuleGroupType } from 'react-querybuilder';

function RemoveRuleAction({ className, disabled, handleOnClick }: ActionProps) {
  return (
    <Tooltip title='删除条件'>
      <Button type='text' className={String(className ?? '')} aria-label='删除条件' icon={<CloseOutlined />} disabled={disabled} onClick={(event) => handleOnClick(event)} />
    </Tooltip>
  );
}

function SearchableSelector(props: AntDValueSelectorProps) {
  return <AntDValueSelector {...props} showSearch optionFilterProp='label' />;
}

export function QueryFilterEditor(props: {
  fields: Array<Field>;
  query: RuleGroupType;
  onChange: (query: RuleGroupType) => void;
  mode?: 'drawer' | 'page';
}) {
  const fieldByName = useMemo(() => new Map(props.fields.map((field) => [field.name, field])), [props.fields]);

  return (
    <div className={`${styles.filterBarBody} ${props.mode === 'page' ? styles.pageEditor : ''}`}>
      <div className={styles.logicBar}>
        <span>条件关系</span>
        <Segmented
          size='small'
          value={props.query.combinator === 'or' ? 'or' : 'and'}
          options={[
            { value: 'and', label: '全部满足' },
            { value: 'or', label: '任意满足' },
          ]}
          onChange={(combinator) => props.onChange({ ...props.query, combinator })}
        />
      </div>

      <div className={styles.filterBarRules}>
        {props.mode === 'page' && (
          <div className={styles.ruleColumnLabels} aria-hidden='true'>
            <span>筛选字段</span>
            <span>筛选条件</span>
            <span>筛选值</span>
            <span />
          </div>
        )}
        <QueryBuilderAntD>
          <QueryBuilder
            fields={props.fields}
            query={props.query}
            onQueryChange={props.onChange}
            combinators={[
              { name: 'and', label: '全部满足' },
              { name: 'or', label: '任意满足' },
            ]}
            listsAsArrays
            resetOnFieldChange
            resetOnOperatorChange
            autoSelectField={false}
            controlElements={{
              valueSelector: SearchableSelector,
              combinatorSelector: null,
              addRuleAction: null,
              addGroupAction: null,
              removeRuleAction: RemoveRuleAction,
            }}
            getValueEditorType={(field, operator) => {
              const definition = fieldByName.get(field);
              if (operator === 'in' || operator === 'contains_any' || operator === 'contains_all') return 'multiselect';
              return typeof definition?.valueEditorType === 'function' ? definition.valueEditorType(operator) : (definition?.valueEditorType ?? 'text');
            }}
            translations={{
              fields: { placeholderName: '__field__', placeholderLabel: '选择字段', title: '筛选字段' },
              operators: { placeholderName: '__operator__', placeholderLabel: '选择条件', title: '筛选条件' },
              addRule: { label: '添加条件', title: '添加条件' },
              removeRule: { label: <CloseOutlined />, title: '删除条件' },
            }}
          />
        </QueryBuilderAntD>
        <Button
          className={styles.addRuleButton}
          icon={<PlusOutlined />}
          onClick={() =>
            props.onChange({
              ...props.query,
              rules: [...props.query.rules, { id: generateID(), field: '__field__', operator: '__operator__', value: '' }],
            })
          }
        >
          添加条件
        </Button>
      </div>
    </div>
  );
}
