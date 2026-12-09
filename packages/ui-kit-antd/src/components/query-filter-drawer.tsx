/**
 * QueryFilter 停靠抽屉（2026-10-13 自家族 console 客户 Filter Bar 上移泛化）：
 * NavContentDrawer 左停靠 + QueryFilterEditor + 底部 清空/应用筛选(/可选保存)。
 * 预装语义（spec 2026-10-13）：打开时草稿 = 已应用条件有规则 ? 已应用条件 : defaultQuery；
 * 「清空」回到 defaultQuery。应用/保存前校验半填（空值行忽略，见 query-filter-model），
 * 回调只收 strip 后的 RuleGroupType，抽屉不自动关（宿主在 onApply 里关）。
 */

import { SaveOutlined } from '@ant-design/icons';
import { App, Button, Tooltip } from 'antd';
import { useEffect, useRef, useState } from 'react';

import { NavContentDrawer } from '../nav';
import { QueryFilterEditor } from './query-filter-editor';
import { countRuleLeaves, emptyRuleGroup, findFirstIncompleteRule, hasAnyRule, stripEmptyRules } from './query-filter-model';
import styles from './query-filter.module.css';
import type { RuleGroupType } from 'react-querybuilder';

function cloneQuery(query: RuleGroupType): RuleGroupType {
  return structuredClone(query);
}

export interface QueryFilterDrawerProps {
  open: boolean;
  fields: Array<import('react-querybuilder').Field>;
  /** 已应用条件基线：打开时草稿 = 有规则 ? clone(query) : clone(defaultQuery ?? emptyRuleGroup()) */
  query: RuleGroupType;
  /** 业务预装初始态；「清空」也回到它 */
  defaultQuery?: RuleGroupType;
  title?: React.ReactNode;
  width?: number | string;
  /** 收 strip 后草稿；抽屉不自动关（宿主关） */
  onApply: (query: RuleGroupType) => void;
  onClose: () => void;
  /** 可选保存动作（如保存常用筛选）：出现则 footer 左侧渲染保存钮 */
  saveAction?: { label: string; onSave: (query: RuleGroupType) => void };
}

export function QueryFilterDrawer(props: QueryFilterDrawerProps) {
  const { message } = App.useApp();
  const [draft, setDraft] = useState<RuleGroupType>(() => cloneQuery(props.query));
  // 只在 关→开 转换时重置草稿：打开期间 baseline（已应用条件/预装）因宿主数据就绪
  // 换身份（如字段/标签树异步加载）不应洗掉用户正在编辑的内容
  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (props.open && !prevOpenRef.current) {
      setDraft(cloneQuery(hasAnyRule(props.query) ? props.query : (props.defaultQuery ?? emptyRuleGroup())));
    }
    prevOpenRef.current = props.open;
  }, [props.defaultQuery, props.open, props.query]);

  const conditionCount = countRuleLeaves(draft);

  const validateAndStrip = (): RuleGroupType | null => {
    const incomplete = findFirstIncompleteRule(draft, props.fields);
    if (incomplete) {
      message.warning(incomplete);
      return null;
    }
    return stripEmptyRules(draft, props.fields);
  };

  const apply = () => {
    const stripped = validateAndStrip();
    if (stripped) props.onApply(stripped);
  };

  const save = () => {
    if (!props.saveAction) return;
    const stripped = validateAndStrip();
    if (stripped) props.saveAction.onSave(stripped);
  };

  return (
    <NavContentDrawer
      title={
        <div className={styles.title}>
          {props.title}
          {conditionCount > 0 && <span className={styles.titleCount}>{conditionCount}</span>}
        </div>
      }
      placement='left'
      size={props.width ?? 'min(400px, calc(100vw - 20px))'}
      mask={{ enabled: true, closable: true }}
      rootClassName={styles.drawerRoot}
      open={props.open}
      onClose={props.onClose}
      footer={
        <div className={styles.footer}>
          {props.saveAction && (
            <Tooltip title={props.saveAction.label}>
              <Button type='text' className={styles.saveButton} aria-label={props.saveAction.label} onClick={save}>
                <SaveOutlined />
                <span className={styles.saveLabel}>{props.saveAction.label}</span>
              </Button>
            </Tooltip>
          )}
          <div className={styles.footerActions}>
            <Button onClick={() => setDraft(cloneQuery(props.defaultQuery ?? emptyRuleGroup()))}>清空</Button>
            <Button type='primary' onClick={apply}>
              应用筛选
            </Button>
          </div>
        </div>
      }
    >
      <QueryFilterEditor fields={props.fields} query={draft} onChange={setDraft} />
    </NavContentDrawer>
  );
}
