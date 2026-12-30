import { Tooltip } from 'antd';
import { InfoIcon } from '@zhenbei/unilibs-icons';
import styles from './tab-label.module.css';
import type { ReactNode } from 'react';

/** 页签图标标签：icon + 文本；extra 可附加徽标等后置元素；tips 传入文案时
 * 展示说明小图标，悬停显示本页签功能说明 */
export function TabLabel(props: { icon: ReactNode; text: ReactNode; extra?: ReactNode; tips?: string }) {
  return (
    <span className={styles.tabLabel}>
      {props.icon}
      {props.text}
      {props.extra}
      {props.tips ? (
        <Tooltip title={props.tips}>
          <InfoIcon size={13} className={styles.tipsIcon} />
        </Tooltip>
      ) : null}
    </span>
  );
}
