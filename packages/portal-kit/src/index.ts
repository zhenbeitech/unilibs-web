/**
 * @zhenbei/unilibs-portal-kit：C 端（Taro H5 + weapp 双目标）微型应用基座。
 *
 * 机制四件 + 组件一件，全部零第三方依赖（weapp 主包体积红线）：
 * - ./mini      自绘基础组件（Button/Checkbox/Dialog/Popup/Skeleton + 弹层状态机），
 *                只吃宿主的 --portal-* CSS 变量与 Tailwind 工具类；
 * - ./theme     多主题 CSS 变量运行时工厂（createCssVarThemeSystem）；
 * - ./store     零依赖 store（createStore/createPersistStore/useStore）；
 * - ./request   轻数据获取 hook（useRequest）；
 * - ./lifecycle 页面生命周期缝（usePageShow/usePageHide/usePageLifecycle）。
 *
 * 主题取值、灰阶、调色板等产品资产永远留守宿主（结构/取值分层，同 design-tokens
 * 先例）；消费契约见包 README（app.css 的 @import + @source inline 两行）。
 */
export * from './lifecycle';
export * from './mini';
export * from './request';
export * from './store';
export * from './theme';
