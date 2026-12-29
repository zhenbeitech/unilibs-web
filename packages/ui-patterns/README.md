# @zhenbei/unilibs-ui-patterns · 页面配方（console 桌面轨，跨仓共享）

console 页面的**唯一写法**：新页面 = 路由壳 + `TablePage` + `useResourceMutation` + 领域配置。
不要再手写 FilterCard/FillCard + Table + useMutation 骨架（存量 51 页按机会迁移）。

## 列表页配方（目标 ≤150 行领域配置）

```tsx
import { TablePage, useResourceMutation } from '@zhenbei/unilibs-ui-patterns';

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
      columns={[...]. satisfies ColumnsType<Thing>}
      actions={(record) => [/* 编辑/发布/删除（Popconfirm） */]}
    />
  );
}
```

- 分页不传 `current` 即非受控（antd 自管页码）；传则受控。
- 行操作列由 `actions` 自动追加，不必写进 columns。
- 空态文字用 `emptyText`；页面头（PageHeader）留在路由壳里，TablePage 不传 title。

## 分层位置（与 2026-09-13 UI 分层 spec 对应）

- 本包 = **console 桌面轨 L4**（页面模式），可直接用 antd/pro-components；
- **跨端轨 L0-L3**（design-tokens / ui-kit-core / ui-kit-dom / ui-kit-taro）只收编
  双端共用件（空态、状态标签等）——console 页面主体不要为了"跨端"绕开本包。
- app-local 的 fill-card / filter-card / panel-empty 为存量供给：新页面不再使用；
  迁移时以 `TablePage`（+ `domComponents.EmptyState`）替代。

## 自定义偏好设置抽屉

在应用的布局模块调用一次 `createSettingsDrawer`。布局根组件挂载
`<SettingsDrawer open={open} onClose={close} />`，各个入口共用同一份开关状态。
为每个应用指定独立的偏好存储键。实际初始布局由偏好默认值决定，`defaultNavLayout` 只控制默认标记。

下面的示例隐藏显示分组，把内容宽度移到布局分组首位，用项目的导航选择器替换内置项，再添加工作区选择器。

```tsx
import { createSettingsDrawer } from '@zhenbei/unilibs-ui-patterns';

const SettingsDrawer = createSettingsDrawer({
  useSettings: useThemeContext,
  navLayouts: navLayoutRegistry,
  renderLayoutPreview: (mode, siderTheme) => <NavLayoutPreview mode={mode} siderTheme={siderTheme} />,
  renderThemePreview: (variant) => <NavThemePreview variant={variant} />,
  customizeSections: (sections, settings) => sections
    .filter(section => section.id !== 'display')
    .map(section => {
      if (section.id !== 'layout') return section;
      const width = section.items.filter(item => item.id === 'contentWidth');
      const rest = section.items.filter(item => item.id !== 'contentWidth');
      return {
        ...section,
        items: [
          ...width,
          ...rest.map(item => item.id === 'navLayout' ? {
            ...item,
            content: <NavigationPicker
              value={settings.layoutPreferences.navLayout}
              onChange={navLayout => settings.updateLayoutPreferences({ navLayout })}
            />,
          } : item),
          { id: 'custom:workspace', content: <WorkspacePicker /> },
        ],
      };
    }),
});
```

`customizeSections` 在每次渲染时接收当前可用的只读分组。按返回顺序渲染，省略空分组。
分组标识必须唯一，条目标识在所属分组内唯一。项目自定义标识使用 `custom:` 前缀。
把项目状态和 Hooks 放在自定义组件中。使用 `renderExtraSections` 或 `footer` 可独立扩展顶部或底部。

| 分组 | 内置条目标识 |
| --- | --- |
| `theme` | `uiStyle`, `resetThemeOverrides` |
| `style` | `themeMode`, `colorPrimary`, `radiusPreset`, `density`, `surfaceStyle` |
| `layout` | `navLayout`, `compactAlgorithm`, `navTheme`, `scrollMode`, `contentWidth`, `fixedHeader`, `fixSidebar` |
| `display` | `colorWeak`, `grayMode` |
