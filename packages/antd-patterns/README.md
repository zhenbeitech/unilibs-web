# @zhenbei/unilibs-antd-patterns

Ant Design page composition for table, search and form workflows. Import both the AntD UI and AntD Patterns `ui.css` files. See [Console Kit](../console-kit/) for the settings drawer.

## 列表页配方（目标 ≤150 行领域配置）

```tsx
import { TablePage, useResourceMutation } from '@zhenbei/unilibs-antd-patterns';

function ThingPanel() {
  const listQuery = useQuery({ queryKey: ['enterprise', 'things', 'list'], queryFn: listThings });

  const del = useResourceMutation({
    mutationFn: deleteThing,
    success: '已删除',
    invalidate: [['enterprise', 'things']],   // 失效查询前缀
  });

  return (
    <TablePage<Thing>
      rowKey='uuid'
      loading={listQuery.isLoading}
      dataSource={rows}
      pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }}
      filter={<ChipsRow />}                      /* 筛选行（分类 chips 等），卡片化 */
      extra={<Flex justify='space-between'>{/* 左搜索 / 右新建 */}</Flex>}
      columns={columns}
      actions={(record) => [/* 编辑/发布/删除（Popconfirm） */]}
    />
  );
}
```

- 分页不传 `current` 即非受控（antd 自管页码）；传则受控。
- 行操作列由 `actions` 自动追加，不必写进 columns。
- 空态文字用 `emptyText`；页面头（PageHeader）留在路由壳里，TablePage 不传 title。

Use `proTableRequestToStandardParams` or `proTableToStandardParams` for outgoing queries and `toProTablePagination` to map API page to ProTable current. Supply stable row identifiers when using `tableData.safeTableData`.
