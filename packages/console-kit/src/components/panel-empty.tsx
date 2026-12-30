import { Alert, Button, Empty, Flex } from 'antd';
import type { ReactNode } from 'react';

export interface PanelEmptyProps {
  description: ReactNode;
  /** Provide only when the current filters can be reset. */
  onClear?: () => void;
  filteredDescription?: ReactNode;
  /** Provide only for a failed request. Keep the original query for retry. */
  onRetry?: () => void;
}

/** Render inside tableProps.locale.emptyText to preserve the header and toolbar. */
export function PanelEmpty({ description, onClear, filteredDescription = '没有符合当前筛选条件的记录', onRetry }: PanelEmptyProps) {
  if (onRetry) {
    return (
      <Alert
        type='error'
        showIcon
        title='列表加载失败'
        action={
          <Button size='small' onClick={() => onRetry()}>
            重试
          </Button>
        }
      />
    );
  }
  return (
    <Flex flex={1} align='center' justify='center' style={{ minHeight: 0 }}>
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={onClear ? filteredDescription : description}>
        {onClear && <Button onClick={onClear}>清空筛选</Button>}
      </Empty>
    </Flex>
  );
}
