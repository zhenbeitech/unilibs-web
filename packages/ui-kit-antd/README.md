# @zhenbei/unilibs-ui-kit-antd

AntD 阵营桌面 console 顶层 kit + 预编译 `ui.css`：导航壳、页面通用组件、图表域、
明快主题（airy）与启动屏。品牌名等宿主差异一律走 props/工厂注入。

## 核心导出

- `nav` 域：导航布局（NavLayout）、品牌（NavBrand）、导航树适配（`createNavTreeAdapter`）、
  状态条、停靠抽屉、布局预览线框；
- `components` 域：QueryFilter 条件组（模型/编辑器/抽屉）、`EchartsChart`、
  `CopyButton`、`FullscreenToggle` 等通用件；
- `display` / `display-charts`：明快主题展示件与 echarts 图表卡 barrel；
- themes（`airy.css`）：明快 uiStyle 形制层；
- `boot-splash` / hooks。

## 最小用法

```tsx
import { createNavTreeAdapter } from '@zhenbei/unilibs-ui-kit-antd';

const adapter = createNavTreeAdapter({
  typeVocab: { catalog: 0, leaf: 1 }, // 宿主菜单类型词汇注入
});
const tree = adapter.buildNavTree(menus, modules, resolveIcon);
```
