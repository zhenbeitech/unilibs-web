---
name: Console 现状审计标准
target: 旧版 Console 升级到 Modern Unilibs Design 前的差距扫描
version: alpha
---

# Console 现状审计标准（AUDIT）

审计回答一个问题：**当前 Console 距离 Modern Unilibs Design（[DESIGN.md](./DESIGN.md)）还有多远？**
只扫描、不改动；输出差异报告与升级等级（L0–L5），作为 [MIGRATION.md](./MIGRATION.md) 的输入。

适用范围：console 型应用（运营台/管理台）。Portal、官网、商城、小程序不适用。

## 一、审计流程

1. **依赖面**：读 `package.json`（app + workspace packages）与 `pnpm-workspace.yaml` catalog，
   记录 `@unilibs/*` 旧线（0.7.x/0.8.x，私有 Aliyun 源）与 `@zhenbei/unilibs-*` 新线（公共 npm）的并存情况。
2. **引用面**：统计旧包 import 的文件数与符号分布（命令见 §四），符号决定拆包映射的工作量。
3. **接入面**：核对 [DESIGN.md](./DESIGN.md) Implementation map 的四层——依赖 / CSS 顺序 / Provider 接线 / Shell。
4. **页面清单**：枚举路由，按页面类型归类（列表/表单/详情/设置/Dashboard/Drawer/Modal/登录/异常），
   标注各页当前实现（ProTable / 裸 Table / TablePage / FormPage / 自定义）。
5. **存量守护**：记录测试规模、lint 守护链、bundle 预算——迁移时的回归基线。

## 二、差异报告模板

| 检查项 | 当前状态 | 目标状态 | 优先级 |
|---|---|---|---|
| 依赖版本 | `@unilibs/ui-kit-antd` 等 0.7.x | `@zhenbei/unilibs-console-kit` 等 0.11.x | P0 |
| CSS 引入 | 旧 3 行 import + 自有桥接 | console-kit README 七行标准顺序 | P0 |
| Theme | 宿主自研 themeConfig 工厂 | `createThemeProvider` + 主题包双轨 | P0 |
| Shell | 旧 `resolveNavLayout` 五布局 | `ConsoleShell`（dual-rail 默认） | P0 |
| 用户偏好 | 旧扁平 theme-settings 键 | console-preferences 文档式 store + 旧键迁移 | P1 |
| 列表页 | ProTable / 裸 Table | TablePage + PanelEmpty 空态 | P1 |
| 表单页 | 0 FormPage；Drawer 宽度散乱 | 520 标准宽 + footer 右对齐 | P1 |
| 空态/异常 | 各自实现 | PanelEmpty 六情形 | P2 |

## 三、升级等级（L0–L5）

| 等级 | 定义 | 完成标准 |
|---|---|---|
| L0 | Legacy | 旧版设计体系（旧包线） |
| L1 | Foundation | 依赖、主题、Tokens 已统一（Phase 2） |
| L2 | Shell | 应用框架已统一（Phase 3） |
| L3 | Components | 公共组件已统一 |
| L4 | Pages | 业务页面完成迁移（Phase 4，按类型批量） |
| L5 | Verified | 视觉与功能验收通过（Phase 5，[CHECKLIST.md](./CHECKLIST.md)） |

跨项目看板示例：

| 项目 | 当前等级 | 页面完成度 | 下一步 |
|---|---|---|---|
| uniscrm-web | L5 | — | 参考项目 |
| uniclaw-web | L4 | 4/38 列表页（代表页已验收） | 批量迁移列表页 |
| … | L0 | 0/N | 现状审计 |

## 四、审计常用命令

```bash
# 旧包引用面（文件数）
for p in ui-patterns ui-kit-antd utils runtime-kit design-tokens http; do
  echo "@$p: $(grep -rl "from '@unilibs/$p'" apps packages --include='*.ts' --include='*.tsx' | wc -l)"
done

# 符号分布（决定拆包映射）
grep -rhE "from '@unilibs/<pkg>'" apps packages --include='*.ts' | grep -oE '\{[^}]+\}' \
  | tr -d '{}' | tr ',' '\n' | sed 's/^ *//;s/ *$//' | sort | uniq -c | sort -rn

# 页面类型盘点（以 TanStack Router 文件路由为例）
ls apps/console/src/routes/**/*.tsx | wc -l
```

## 五、输出物

审计结束应产出：差异报告（§二模板）、页面类型清单与数量、升级等级评定、
特殊情况清单（编辑器/画布/复杂网格等保留专用实现的页面）、回归基线（测试/lint/build 现状，含存量红）。
