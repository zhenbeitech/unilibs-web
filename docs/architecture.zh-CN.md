# Unilibs Web 前端架构与设计选型

`unilibs-web` 是前端公共库的总称。先用任务判断页面属于 Console 还是 Portal，再选视觉风格和技术方案。同一套业务代码可以面向多个构建目标。

## 用一个商城说明边界

| 场景 | 谁在完成什么任务 | 归属 |
|---|---|---|
| 官网、商品目录、结算 | 访客了解品牌，顾客选购商品 | Portal |
| 会员中心、我的订单 | 顾客维护自己的资料和订单 | Portal |
| 订单管理、库存配置 | 运营人员处理多位顾客的订单或配置服务 | Console |
| 手机上审核退款 | 运营人员执行有权限限制的审核 | Console |

登录状态、屏幕大小、表格的有无都不能单独决定归属。一个项目可以同时包含两类页面，按应用或路由指定设计指南。Portal 覆盖这里面向用户的前台体验，`portal-kit` 只提供其中可复用的 React 能力。官网可以直接采用设计文件，编辑器、地图等专用界面还需要自己的交互规范。

## 一套代码如何适配多端

以 Taro 商城的订单详情为例。页面共享订单模型、状态、价格计算、权限、提交与重试逻辑。

```text
同一个订单详情页面
├── H5 构建
│   ├── 宽浏览器窗口    明细和订单摘要并排
│   └── 窄浏览器窗口    单列明细，底部显示支付操作
└── 微信小程序构建      同一份明细和操作，接入原生导航、分享与安全区
```

团队常说的 H5 指浏览器页面，这里桌面和手机可以访问同一份 Web 构建产物。微信小程序有自己的构建产物。Mobile 描述小屏、触控、软键盘等使用条件，Console 和 Portal 都会遇到。因此这里保留 `portal-kit`，无需按设备拆出 `mobile-kit`、两套页面或两份视觉规范。

例如顾客在窄屏选择了配送方式，窗口变宽后选择仍在。页面重新显示时按同一规则检查订单是否已支付。平台差异集中处理在获取路由参数、页面显示事件和存储这些位置。

## 代码如何组合

下表省略 npm 前缀 `@zhenbei/unilibs-`。依赖方向为 `taro-kit → portal-kit → React`。

| 要做的事 | 按需选择 |
|---|---|
| 复用后台导航、工作台、设置 | [console-kit](../packages/console-kit/README.md)，Ant Design 提供底层控件，视觉遵循 Modern Unilibs Design |
| 共享请求状态、应用状态、主题选择和弹层过渡 | [portal-kit](../packages/portal-kit/README.md)，普通 React 工程可独立使用 |
| 在 Taro 里处理路由参数、页面事件、平台存储、主题和自绘控件 | [taro-kit](../packages/taro-kit/README.md)，沿用宿主的虚拟模块映射 |
| 接入 Taro 网络请求或 NutUI 控件 | 分别按需选择 [http-taro](../packages/http-taro/) 和 [taro-ui](../packages/taro-ui/) |

同一段代码可在两个 Taro 目标中使用。请求函数由应用提供。

```ts
import { useRequest } from '@zhenbei/unilibs-portal-kit';
import { useRouteParams } from '@zhenbei/unilibs-taro-kit';

export function useOrder<T>(load: (id: string) => Promise<T>) {
  const { id } = useRouteParams();
  return useRequest(() => id ? load(id) : Promise.resolve(null), [id, load]);
}
```

从旧版迁移时，先看[导入对照表](../README.md#migrating-from-the-combined-portal-package)。需要保留原有 Taro 存储的页面使用 `createTaroPersistStore`，沿用原键名、版本和迁移函数。普通浏览器默认使用 `localStorage`，也可以注入存储实现。

## 新项目如何复用设计

1. 找到[设计目录](../designs/README.md)。管理任务使用 Console 指南。面向用户的任务先读 Portal 通用原则，再选一套适合品牌与内容的视觉指南。
2. 把所选文件路径写入应用的开发说明或 AGENTS.md。独立仓库可以将通用原则存为 `docs/portal-principles.md`，在应用根目录放所选风格的 `DESIGN.md`，让开发者和助手同时阅读两份文件。
3. 在应用内定义品牌色、字体资源、文案、可用功能和业务规则。一套视觉可以用于多个终端，一个产品也可以为独立的活动站选择另一套风格。
4. 按实际发布目标检查宽窄布局、键盘与触控、加载失败、返回恢复和重复提交。Taro 项目分别构建 H5 和小程序，并在实际设备上检查原生导航与安全区。

可以直接给开发助手这样的任务。

> 阅读 Portal 通用原则和 Luxury 指南，设计同一个商品详情页。宽屏并排展示图片与选项，窄屏让选项跟在主图后。保留已选规格和库存提示，展示缺货与加入购物车失败时的恢复路径。H5 和小程序共享业务代码。
