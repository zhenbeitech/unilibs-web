---
name: Console 升级指南
target: 旧版 Console（@unilibs 0.7.x 线）迁移到 Modern Unilibs Design（@zhenbei 0.11.x 线）
version: alpha
---

# Console 升级指南（MIGRATION）

回答：**具体怎么升级？** 五个阶段按序执行，每阶段以 typecheck/test 为门。
本指南由 uniclaw-web 试点（2026-12-31，@unilibs 0.7.20 → @zhenbei 0.11.0）校准，
参考项目 uniscrm-web（首个完整落地 Modern Unilibs Design 的宿主）。

前置：先按 [AUDIT.md](./AUDIT.md) 完成现状审计。规范本身见 [DESIGN.md](./DESIGN.md)。

```text
Phase 1 现状审计 → Phase 2 基础设施 → Phase 3 应用框架 → Phase 4 业务页面 → Phase 5 验收
```

## Phase 2 · 基础设施

### 2.1 依赖切换

`pnpm-workspace.yaml` catalog 精确锁定全家同版 + registry 显式映射：

```yaml
registries:
  '@zhenbei': https://registry.npmjs.org/
catalog:
  '@zhenbei/unilibs-antd-patterns': 0.11.0   # + antd-ui / console-kit / base /
  '@zhenbei/unilibs-console-kit': 0.11.0     #   http / design-tokens / react-runtime /
  ...                                        #   rest-client / tanstack-kit / web-utils
minimumReleaseAgeExclude:
  - '@zhenbei/unilibs-*@0.11.0'
```

三个 package.json（app / runtime / api-client）同步：删 `@unilibs/*` 旧条目，加新条目。
app 直接依赖通常为 `console-kit + antd-ui + antd-patterns + web-utils`（+ 用到 `design-tokens` / `rest-client` 的再加）。

### 2.2 符号级 import 重命名（含拆包）

机械替换 + 符号拆分（试点 117 import + 10 export，codemod 后手工收尾）：

| 旧包 | 新落点（按符号） |
|---|---|
| `ui-patterns` | `antd-patterns`（全部；`createSettingsDrawer`→console-kit `createConsoleSettingsDrawer`） |
| `ui-kit-antd` | 控件 → `antd-ui`；nav 注册表/`NavStatusFallback`/`dismissBootSplash`/`PanelEmpty` → `console-kit` |
| `runtime-kit` | session/policies/feedback/route-metadata → `react-runtime`；query/bootstrap/error → `tanstack-kit`；menus/PermissionGuard/layout stores/themes → `console-kit`；`FeedbackBridge` → `antd-ui` |
| `utils` | logger/plugin/transformers/错误类 → `base`；storage/clipboard/screen-mode/route-metadata 类型 → `web-utils`；`buildRsqlFilter` → `rest-client`；`createPerModeLayoutStore` → `console-kit`；`defaultQueryClientConfig` → `tanstack-kit` |
| `design-tokens` / `http` | 同名 `@zhenbei/unilibs-design-tokens` / `-http` |

官方映射正本：unilibs-web README「Breaking changes in 0.10」。

### 2.3 CSS 引入顺序（console-kit README 七行契约）

```css
@import 'tailwindcss';                          /* 宿主自留 */
@import '@zhenbei/unilibs-antd-ui/ui.css';
@import '@zhenbei/unilibs-antd-patterns/ui.css';
@import '@zhenbei/unilibs-console-kit/ui.css';
@import '@zhenbei/unilibs-console-kit/tokens.css';
@import './tokens/tokens.css';                  /* 宿主品牌种子，必须后于 kit tokens */
@import './vendor-patches/*.css';               /* 宿主补丁 */
@import '@zhenbei/unilibs-console-kit/themes/theme-packs.css';
@import '@zhenbei/unilibs-console-kit/shell.css'; /* --console-* 依赖前置基线，必须最后 */
```

### 2.4 偏好/主题层（runtime 包六件套，uniscrm 同构）

`packages/runtime/src/preferences/`：

- `schema.ts`：品牌主色 + 产品默认（如 scrollMode）经 `createDefaultSettings` 绑定
- `theme-packs.ts`：`CLERK/LINEAR/STRIPE` 透传 + `CLASSIC` 按宿主品牌色改写
- `console-preferences.ts`：`createConsolePreferences`（`defaultShellMode: 'dual-rail'`）
  **+ 旧扁平 theme-settings 键的一次性迁移**（无新文档而旧键在 → `updateTheme(readStoredThemeSettings())`）
- `storage.ts`：`createThemeSettingsStorage`，键名沿用旧值（index.html 预绘制脚本读它）
- `theme-provider.tsx`：双轨 `createThemeConfig`——有 themePack 走 `createUnilibsThemeConfig`
  （classic 包追加宿主字体/组件 token；其余包只调 `colorTextDescription`）；无 pack 走宿主旧工厂
- `index.ts`：`export * from '@zhenbei/unilibs-console-kit'` + 本地绑定

## Phase 3 · 应用框架

- `app-layout.tsx`：`ConsoleShell mode={shellMode} navLayout registry`，
  `key={shellMode === 'kit' ? navLayout : shellMode}`（模式切换 = 重挂载）；
  现代 shell 折叠态走本地 state，kit 轨走 `createPerModeLayoutStore`
- 设置抽屉：`createConsoleSettingsDrawer`（模块级创建——React Compiler 禁渲染期建组件；
  `onOpenWorkbench` 委托宿主外观路由，如 `/appearance` 渲染 `ThemeWorkbench`）
- 命令面板：`CommandPalette`（header trailing 搜索入口 + `menu` / `onNavigate`）
- 菜单/权限/品牌/业务逻辑全部留宿主

## Phase 4 · 业务页面（按类型批量，先代表页后推广）

| 类型 | 升级目标 | 代表页参照 |
|---|---|---|
| 列表页 | TablePage：`filter`/`filterToolbar` 工具栏、`actions` 列、`tableProps.locale.emptyText = PanelEmpty`（onClear 仅筛选态 / onRetry 仅失败态） | uniclaw `iam/users.tsx`；uniscrm `customer-labels` |
| 表单 Drawer | `size={520}` 标准 + `destroyOnHidden` + footer `<Flex justify='flex-end' gap='small'>` 取消/主按钮（`form.submit()`） | 同上 |
| 详情页 | 身份信息区 + `Descriptions` 分组 + Tabs | 结构合规即自动获得新视觉 |
| 编辑器/画布 | 保留专用实现，统一视觉语言 | workflows xyflow |

## 已知坑（试点实录）

1. **测试 locale**：旧 `PageContainer`（pro-components 包装）子树隐式 zh_CN；新版轻量实现不带。
   页面级 spec 装置需显式 `<ConfigProvider locale={zhCN}>`（对齐 `__root` 真实上下文）。
2. **`FeedbackInstances.message` 类型收窄**为 `(content, duration?)`；桥实际安装 antd 实例，
   ArgsProps 形式（key 去重）运行时兼容——带注释 `as unknown as string` 保留行为。
3. **`initWebVitals(port)`** 显式接收 web-vitals 函数束：`initWebVitals(await import('web-vitals'))`。
4. **module augmentation**（如 `RouteAccessMetadata.requireTier`）需重定向到新声明包
   （`@zhenbei/unilibs-react-runtime` contracts）。
5. **pro 专属 props**：新版 PageContainer 无 `avatar` 等 pro props——用到的页面暂切
   `@ant-design/pro-components` 直引，Phase 4 详情页规范化时收敛。
6. **根 index 星号冲突**：preferences 桶 `export * from console-kit` 与本地 navigation 同名
   （`buildMenuTree` 等）——根 index 显式 re-export 本地实现压过 star（ESM 语义）。
7. **TablePage ≤360px 溢出补丁**（OPT-035 类）已被 0.11 模板 `Flex wrap` 结构性解决，删除。
8. **bundle 预算**：全局 CSS 内联七层后 index CSS 增长（uniclaw 62→97KB），预算需显式上调并注释。

## Phase 5 · 验收

见 [CHECKLIST.md](./CHECKLIST.md)。工程门：typecheck / vitest / lint（含守护链）/ build +
dev server 七层 CSS 内联验证；视觉门：明暗双模式截图对照（dual-rail / 外观工作台 / 代表页）。
