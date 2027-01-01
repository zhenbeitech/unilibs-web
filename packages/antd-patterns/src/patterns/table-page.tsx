/**
 * 表格页面模式组件 —— 列表页「房屋骨架」标准
 *
 * @description
 * 标准列表页配方：PageHeader → 筛选行卡片（左筛选 / 右新建按钮位）→ 视口填充内容卡
 * （Table `scroll={{ y: '100%' }}` 内部滚动）。壳样式自包含：antd Card/Flex + 组件内
 * 注入的少量 CSS（与 console 房屋骨架 fill-card 同款视觉，不 import 应用层代码）。
 *
 * @features
 * - PageHeader 标题/副标题，toolbar 兼容渲染于 PageHeader extra
 * - 筛选卡：`filter`/`searchProps`（左）与 `filterToolbar`（右）space-between 同行
 * - 内容卡撑满视口剩余高度，表头钉顶、表体内部滚动、分页贴卡底
 * - `empty` 存在且数据空且非 loading 时替代表格渲染（如 console PanelEmpty）
 * - `actions` 自动追加操作列（`actionsWidth` 定宽），`tableProps` 逃生舱透传
 *
 * @example
 * ```tsx
 * function UserListPage() {
 *   return (
 *     <TablePage<User>
 *       title="用户管理"
 *       columns={columns}
 *       dataSource={users}
 *       rowKey="id"
 *       filter={<UserFilterForm />}
 *       filterToolbar={<Button type="primary">创建用户</Button>}
 *       actions={(record) => [
 *         <Button key="edit">编辑</Button>,
 *         <Button key="delete" danger>删除</Button>,
 *       ]}
 *       empty={<PanelEmpty description="暂无用户" />}
 *     />
 *   );
 * }
 * ```
 */

import { MoreIcon } from '@zhenbei/unilibs-icons';
import { App, Button, Dropdown, Flex, Grid, Popconfirm, Table } from 'antd';
import { PageHeader } from '@zhenbei/unilibs-antd-ui';
import { useRef, useState } from 'react';
import { usePermissionPort } from '../access-port';
import { createFillCardFamily } from './fill-card';
import { SearchBar } from './search-bar';
import type { ReactNode } from 'react';
import type { MenuProps, TablePaginationConfig, TableProps } from 'antd';
import type { SearchBarProps } from './search-bar';

type MenuItemType = NonNullable<MenuProps['items']>[number];
type ItemType = MenuItemType;

// 沿用当前 ConfigProvider 的卡面，不额外覆盖暗色背景。
const { FillCard, FilterCard } = createFillCardFamily({ useIsDarkMode: () => ({ isDarkMode: false }) });

/**
 * 表格页面属性
 */
export interface TablePageProps<T = any> {
  /**
   * 页面标题（渲染 ui-kit PageHeader）
   */
  title?: string;

  /**
   * 页面副标题
   */
  subtitle?: string;

  /**
   * 表格列配置
   */
  columns: TableProps<T>['columns'];

  /**
   * 数据源
   */
  dataSource: Array<T>;

  /**
   * 行的唯一标识
   */
  rowKey: TableProps<T>['rowKey'];

  /**
   * 加载状态
   */
  loading?: boolean;

  /**
   * 分页配置；缺省 { pageSize: 20, showSizeChanger: true, showTotal }，false 关闭分页
   */
  pagination?: TablePaginationConfig | false;

  /**
   * 筛选区左段（分类 chips / 状态筛选等）
   */
  filter?: ReactNode;

  /**
   * 筛选区右段（新建按钮位），与左段 Flex space-between 同行
   */
  filterToolbar?: ReactNode;

  /**
   * 兼容保留：渲染于 PageHeader extra
   */
  toolbar?: ReactNode;

  /**
   * 行操作，自动追加操作列
   */
  actions?: (record: T) => ReactNode | Array<ReactNode>;

  /**
   * 操作列宽度，默认 200
   */
  actionsWidth?: number;

  /**
   * 行选择配置
   */
  rowSelection?: TableProps<T>['rowSelection'];

  /**
   * 逃生舱：expandable/scroll/样式等透传 Table（columns/rowKey/pagination 等以顶层为准）
   */
  tableProps?: TableProps<T>;

  /**
   * 空状态：dataSource 空 且 !loading 时替换 Table 渲染（如 console PanelEmpty）
   */
  empty?: ReactNode;

  /**
   * 字段配置式搜索，渲染在 filter 位置
   */
  searchProps?: SearchBarProps;

  /**
   * 行事件属性
   */
  onRow?: TableProps<T>['onRow'];
}

/**
 * 表格页面组件
 */
export function TablePage<T = any>({
  title,
  subtitle,
  columns,
  dataSource,
  rowKey,
  loading,
  pagination = { pageSize: 20, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` },
  filter,
  filterToolbar,
  toolbar,
  actions,
  actionsWidth = 200,
  rowSelection,
  tableProps,
  empty,
  searchProps,
  onRow,
}: TablePageProps<T>) {
  const { xs } = Grid.useBreakpoint();
  const pageConfig: TablePaginationConfig | false =
    xs && pagination && pagination.responsive !== false ? { size: 'small', showLessItems: true, ...pagination } : pagination;

  // 处理行操作
  const renderActions = (record: T) => {
    if (!actions) return null;

    const actionNodes = actions(record);

    if (Array.isArray(actionNodes)) {
      return (
        <div className='flex gap-2'>
          {actionNodes.map((action, index) => (
            <span key={index}>{action}</span>
          ))}
        </div>
      );
    }

    return actionNodes;
  };

  // 处理列配置（添加操作列）
  const finalColumns = [...(columns ?? [])];
  if (actions) {
    finalColumns.push({
      title: '操作',
      key: 'actions',
      width: actionsWidth,
      render: (_: any, record: T) => renderActions(record),
    });
  }

  const showEmpty = !loading && dataSource.length === 0 && empty != null;
  const hasFilterRow = Boolean(filter || searchProps || filterToolbar);

  return (
    <div className='table-page'>
      {title ? <PageHeader title={title} subtitle={subtitle} extra={toolbar} /> : toolbar ? <div className='mb-4 flex justify-end'>{toolbar}</div> : null}

      {hasFilterRow && (
        <FilterCard className='table-page-filter'>
          <Flex justify='space-between' align='start' gap={12} wrap>
            {(filter || searchProps) && (
              <Flex align='center' gap={8} wrap flex='1 1 320px'>
                {filter}
                {searchProps && (
                  <div style={{ width: '100%' }}>
                    <SearchBar {...searchProps} />
                  </div>
                )}
              </Flex>
            )}
            {filterToolbar && (
              <Flex wrap align='center' gap={8} style={{ marginInlineStart: 'auto' }}>
                {filterToolbar}
              </Flex>
            )}
          </Flex>
        </FilterCard>
      )}

      <FillCard className='table-page-fill'>
        {showEmpty ? (
          <div className='flex min-h-0 flex-1 items-center justify-center'>{empty}</div>
        ) : (
          <Table<T>
            {...tableProps}
            columns={finalColumns}
            dataSource={dataSource}
            rowKey={rowKey}
            loading={loading}
            pagination={pageConfig}
            rowSelection={rowSelection}
            onRow={onRow}
            scroll={{ y: '100%', ...tableProps?.scroll }}
            locale={tableProps?.locale ?? { emptyText: '暂无数据' }}
          />
        )}
      </FillCard>
    </div>
  );
}

/**
 * 表格页面工具栏组件
 */
export interface TableToolbarProps {
  /**
   * 左侧内容
   */
  left?: ReactNode;

  /**
   * 右侧操作按钮
   */
  right?: ReactNode;

  /**
   * 是否显示边框
   */
  bordered?: boolean;

  /**
   * 是否显示背景
   */
  background?: boolean;

  /**
   * 内边距
   */
  padding?: boolean | 'small' | 'large';
}

/**
 * 表格工具栏组件
 */
export function TableToolbar({ left, right, bordered = true, background = true, padding = true }: TableToolbarProps) {
  const paddingClass = padding === true ? 'p-4' : padding === false ? '' : padding === 'small' ? 'p-2' : 'p-6';
  const backgroundClass = background ? 'bg-background' : '';
  const borderClass = bordered ? 'border border-border' : '';

  return (
    <div className={`flex items-center justify-between ${paddingClass} ${backgroundClass} ${borderClass} rounded-lg mb-4`}>
      <div className='flex-1'>{left}</div>
      <div className='flex gap-2'>{right}</div>
    </div>
  );
}

/**
 * 表格操作列条目
 */
export interface TableActionItem<T = any> {
  key: string;
  label: string;
  icon?: ReactNode;
  onClick?: (record: T) => void;
  disabled?: boolean;
  loading?: boolean;
  hidden?: boolean;
  danger?: boolean;
  type?: 'primary' | 'default' | 'dashed' | 'link' | 'text';
  permission?: string;
  confirm?: {
    title: string;
    content?: string;
    okText?: string;
    cancelText?: string;
  };
}

export interface TableActionsProps<T = any> {
  /**
   * 操作按钮列表
   */
  actions: Array<TableActionItem<T>>;

  /**
   * 当前行数据：点击回调以此回传（由 actions 列渲染回调透传；必填——
   * 类型层面杜绝 onClick 拿到 undefined 的旧 bug）
   */
  record: T;

  /**
   * 最大外露数量（默认 2；超出自动收拢进「⋯」下拉菜单，避免操作列过宽）
   */
  maxCount?: number;

  /**
   * 是否显示更多按钮文本
   */
  showMoreText?: boolean;
}

/**
 * 表格操作列组件（AntD Button + Popconfirm + Dropdown 收拢规范）
 */
export function TableActions<T = any>({ actions, record, maxCount = 2, showMoreText = false }: TableActionsProps<T>) {
  const moreButton = useRef<HTMLButtonElement>(null);
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const { modal } = App.useApp();
  const { hasPermission } = usePermissionPort();

  const permittedActions = actions.filter((action) => {
    if (action.hidden) {
      return false;
    }
    if (!action.permission) {
      return true;
    }
    return hasPermission(action.permission);
  });

  if (permittedActions.length === 0) {
    return null;
  }

  const displayActions = maxCount > 0 ? permittedActions.slice(0, maxCount) : permittedActions;
  const moreActions = maxCount > 0 ? permittedActions.slice(maxCount) : [];

  const handleActionClick = (action: TableActionItem<T>) => {
    action.onClick?.(record);
  };

  const handleOverflowClick = (action: TableActionItem<T>) => {
    setMoreMenuVisible(false);
    if (action.confirm) {
      modal.confirm({
        title: action.confirm.title,
        content: action.confirm.content,
        okText: action.confirm.okText ?? '确认',
        cancelText: action.confirm.cancelText ?? '取消',
        okButtonProps: action.danger ? { danger: true } : undefined,
        onOk: () => handleActionClick(action),
      });
      return;
    }
    handleActionClick(action);
  };

  const moreMenuItems: Array<ItemType> = moreActions.map((action): MenuItemType => ({
    key: action.key,
    label: action.label,
    icon: action.icon,
    disabled: action.disabled || action.loading,
    danger: action.danger,
    onClick: () => handleOverflowClick(action),
  }));

  const renderAction = (action: TableActionItem<T>) => {
    const button = (
      <Button
        key={action.key}
        type={action.type ?? 'link'}
        size='small'
        icon={action.icon}
        danger={action.danger}
        disabled={action.disabled}
        loading={action.loading}
        className='!px-1.5'
        onClick={action.confirm ? undefined : () => handleActionClick(action)}
      >
        {action.label}
      </Button>
    );

    if (action.confirm) {
      return (
        <Popconfirm
          key={action.key}
          title={action.confirm.title}
          description={action.confirm.content}
          okText={action.confirm.okText ?? '确认'}
          cancelText={action.confirm.cancelText ?? '取消'}
          okButtonProps={action.danger ? { danger: true } : undefined}
          onConfirm={() => handleActionClick(action)}
        >
          {button}
        </Popconfirm>
      );
    }

    return button;
  };

  return (
    <div className='inline-flex items-center gap-0.5'>
      {displayActions.map((action) => renderAction(action))}

      {moreActions.length > 0 && (
        <Dropdown
          autoFocus
          menu={{
            items: moreMenuItems,
            onKeyDown: (event) => {
              // Do not let the same Enter activate a newly focused dialog button.
              if (event.key === 'Enter') event.preventDefault();
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              setMoreMenuVisible(false);
              // Arrow navigation schedules its own focus in this frame.
              requestAnimationFrame(() => moreButton.current?.focus({ preventScroll: true }));
            },
          }}
          trigger={['click']}
          onOpenChange={setMoreMenuVisible}
          open={moreMenuVisible}
        >
          <Button
            ref={moreButton}
            aria-haspopup='menu'
            aria-expanded={moreMenuVisible}
            type='text'
            size='small'
            aria-label='更多操作'
            icon={!showMoreText ? <MoreIcon /> : undefined}
            className='unilibs-table-actions-more !px-1.5'
            onClick={(event) => event.preventDefault()}
          >
            {showMoreText ? '更多' : null}
          </Button>
        </Dropdown>
      )}
    </div>
  );
}

// 导出 SearchBar（如果不存在）
export { SearchBar } from './search-bar';

export default TablePage;
