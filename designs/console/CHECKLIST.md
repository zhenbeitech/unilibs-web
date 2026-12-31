---
name: Console 升级验收清单
target: 确认 Console 已完成 Modern Unilibs Design 升级（L4 → L5）
version: alpha
---

# Console 升级验收清单（CHECKLIST）

回答：**如何确认升级完成？** 三个维度全过即 L5（Verified）。
逐项勾选；任何一项不过即回到对应 Phase 修复。

## 一、工程验收（硬门，全绿才算过）

- [ ] `pnpm -r typecheck` 全绿（app + 全部 workspace packages）
- [ ] `pnpm -r test` 全绿；若有失败，逐项与迁移前干净基线（git worktree HEAD）对照，
      确认均为**存量红**且列明清单
- [ ] `pnpm lint` 全绿（0 error；告警数不高于迁移前基线，ratchet 不放宽）
- [ ] 守护链逐项过：theme-tokens 检查（七行引入顺序契约）/ antd 静态方法禁令 /
      boot-chunk 顺序（如宿主有）
- [ ] `build:prod` 成功；bundle 预算若因设计体系 CSS 增长而调整，必须显式改预算文件并注释原因
- [ ] dev server 启动无 transform 错误；served styles.css 中七层标记齐备
      （`table-page` / `page-header` / `data-ui-style` / `--radius-sm` / `--console-bg` / `--console-rail-bg`）
- [ ] 旧包零残留：`grep -r "@unilibs/" apps packages --include='*.ts*'` 仅剩注释；
      `.npmrc` 旧 scope 映射已注释或移除（**勿提交 token**）

## 二、交互验收（逐场景走查）

- [ ] **Shell**：dual-rail 默认呈现（图标轨 + 上下文面板 + 顶栏）；偏好抽屉可切
      kit/classic/mixed/top/rail/workspace 与 studio-top，切换即重挂载、选中态正确
- [ ] **导航**：菜单树渲染正常（图标/分组/角标）；activeKey 高亮（3px 边标）；
      面包屑随路由；CommandPalette 可搜索并可跳转
- [ ] **明暗模式**：设置抽屉切换 浅色/深色/跟随系统 全生效；刷新后保持（新文档键）；
      **旧用户偏好迁移**：预置旧扁平 theme-settings 键的浏览器首次进入，
      明暗/主色/紧凑等偏好被带回，shellMode 落 dual-rail
- [ ] **外观工作台**（/appearance）：主题包切换（Modern Unilibs Design / 极简黑白 /
      精致微光 / 经典品牌版）即时生效且持久化；样例区随主题刷新
- [ ] **列表页（代表页）**：筛选（onSearch 重置页码）/ 刷新 / 权限按钮显隐 / 分页
      showTotal / 行操作（含确认类）；**空态六情形**：无数据、有筛选（onClear）、
      请求失败（onRetry，失败 ≠ 空）
- [ ] **表单 Drawer**：520 标准宽、footer 右对齐 取消/主按钮、校验失败不关闭、
      成功后 resetFields、ESC/遮罩/关闭三径一致
- [ ] **全局反馈**：mutation 失败 toast（同 key 不叠条）；antd 静态方法零使用
- [ ] **响应式**：窄屏（≤768）侧栏转 overlay，路由切换自动收起

## 三、视觉验收（截图对照，明暗各一组）

- [ ] dual-rail 全景（图标轨 / 上下文面板 / 顶栏 / 内容区）
- [ ] 列表代表页（TablePage 工具栏 + 表格 + 分页 + 空态）
- [ ] 外观工作台（ThemeWorkbench + 样例区）
- [ ] 登录页 / 异常页（403 / 404 / 500）
- [ ] 对照项：颜色（violet 强调色仅在 Modern 包轨）、字号（page-title 20/28 600、
      record 13.5、column-label 11.5）、圆角（control 9 / panel 14）、间距
      （toolbar-to-table 12 / grid 14 / stack 20）、hairline 层次
- [ ] 截图归档到项目 `docs/` 或升级记录，注明日期与设计版本

## 四、升级等级判定

工程 + 交互 + 视觉三清单全过 → **L5**；有条件豁免项（如存量红测试）须在升级记录中
列明责任人与后续计划。升级记录建议字段：日期、设计版本（DESIGN.md version）、
依赖版本、等级、豁免清单、下一步。
