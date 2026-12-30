/**
 * 视口填充卡片家族 —— 列表页「房屋骨架」标准容器
 *
 * @description
 * createFillCardFamily 工厂：宿主注入暗色探测 hook（useIsDarkMode，返回
 * { isDarkMode }），返回 { FillCard, FilterCard, FillPane } 三件。与 console
 * 各仓同名房屋骨架同源（2026-10-07 三仓收敛上移，宿主超集形态为骨）：
 * - FillCard：antd Card 实测撑满视口剩余高度（滚动容器 .ant-layout-content），
 *   最小 200 兜底；暗色下卡面抬升（colorBgElevated + colorBorder 描边）并打
 *   fill-card-surface 标记类，由配套 CSS 把内部表格背景置透明贴齐卡面
 * - FilterCard：查询条件卡（fill 关闭 + 紧凑 body + 与下方主卡间 8px 底色分隔）
 * - FillPane：非卡片形态（Tabs 面板等）的撑满容器，行为与 FillCard 对齐
 * 配套 CSS 组件内注入（表格表头钉顶/表体内部滚动/分页贴卡底、Tabs 与纵向
 * Space 高度直通、暗色表面规则），类名沿用 fill-card / fill-card-surface，
 * 宿主自定义样式与既有全局规则兼容。
 *
 * @example
 * ```tsx
 * // 宿主 components/common/fill-card.tsx 绑定一次，消费面零改动
 * const { FillCard, FilterCard, FillPane } = createFillCardFamily({
 *   useIsDarkMode: useThemeContext,
 * });
 * export { FillCard, FilterCard, FillPane };
 * ```
 */

import { Card, theme } from 'antd';
import type { CardProps } from 'antd';
import { useViewportFillStyle } from '../hooks/use-viewport-fill';
import type { CSSProperties, ReactNode } from 'react';

/** fill-card 标记类的配套 CSS：表格填充链（fixed header + 内部滚动 + 分页贴底）、
 * Tabs / 纵向 Space 高度直通、暗色抬升表面（fill-card-surface 仅暗色注入）。 */
const FILL_CARD_CSS = `
/* 依据实际可用宽度适配侧栏、分栏及小屏。卡片只调整直属 body，不改变嵌套卡片。 */
.ant-card.fill-card {
  container: list-card / inline-size;
  min-width: 0;
}
.ant-card.fill-card > .ant-card-body {
  min-width: 0;
  padding: 16px;
}
.ant-card.fill-card.filter-card > .ant-card-body {
  padding-block: 12px;
}
.filter-card > .ant-card-body > .ant-flex > *,
.filter-card > .ant-card-body > .ant-flex > .ant-flex > *,
.filter-card > .ant-card-body > .ant-flex > .ant-space > .ant-space-item {
  min-width: 0;
  max-width: 100%;
}
@container list-card (max-width: 640px) {
  .ant-card.fill-card > .ant-card-body {
    padding: 12px;
  }
  .filter-card > .ant-card-body > .ant-flex > .ant-flex:not(.ant-flex-vertical) {
    flex-wrap: wrap;
  }
}

@container list-card (max-width: 480px) {
  .filter-card > .ant-card-body > .ant-flex > .ant-flex:not(.ant-flex-vertical) > .ant-input-search {
    flex: 1 1 200px;
  }
}

/* 操作列可能比剩余表宽还宽。窄表让固定列随内容一起滚动，仍保留纵向固定表头。 */
.fill-card .ant-table-wrapper {
  container: list-table / inline-size;
  min-width: 0;
}
@container list-table (max-width: 640px) {
  .fill-card .ant-table-wrapper .ant-table-cell.ant-table-cell-fix {
    position: static;
  }
  .fill-card .ant-table-wrapper .ant-table-cell-fix::after {
    display: none;
  }
}

.fill-card .ant-table-wrapper,
.fill-card .ant-table-wrapper > .ant-spin-nested-loading,
.fill-card .ant-table-wrapper > .ant-spin,
.fill-card .ant-table-wrapper .ant-spin-container,
.fill-card .ant-table-wrapper .ant-table,
.fill-card .ant-table-wrapper .ant-table-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.fill-card .ant-table-wrapper .ant-table-header {
  flex-shrink: 0;
}

.fill-card .ant-table-wrapper .ant-table-body {
  flex: 1;
  min-height: 0;
}

.fill-card .ant-table-wrapper .ant-table-pagination.ant-pagination {
  flex-shrink: 0;
  margin-bottom: 0;
}

/* Tabs 间接层直通：FillPane/FillCard 下的 Tabs 把剩余高度传给激活 tabpane，
   让 tabpane 内的表格列表走同一条填充链（非激活 pane 为 display:none 不受影响） */
.fill-card .ant-tabs {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.fill-card .ant-tabs-nav {
  flex-shrink: 0;
}

.fill-card .ant-tabs-content-holder {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.fill-card .ant-tabs-content,
.fill-card .ant-tabs-tabpane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* 纵向 Space 直通（叠卡页 FillCard 内整列内容经 Space 排布）：
   仅撑满最后一个 item（表格所在层），前面的筛选项保持自然高度 */
.fill-card > .ant-space-vertical {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.fill-card > .ant-space-vertical > .ant-space-item:last-child {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* FillCard 暗色抬升表面：表格自带容器色深过卡面会形成卡中卡，置透明贴齐卡面
   （标记类仅在暗色主题下由 FillCard 注入，浅色不受影响） */

.fill-card-surface .ant-table-wrapper .ant-table,
.fill-card-surface .ant-table {
  background: transparent;
}

/* 固定列需要不透明背景防横向滚动穿透，改用抬升卡面色而非容器色；
   表头固定格沿用表头底色（antd 新版类名为 fix-start/fix-end，旧版为 fix-left/fix-right） */
.fill-card-surface .ant-table-cell-fix-start,
.fill-card-surface .ant-table-cell-fix-end,
.fill-card-surface .ant-table-cell-fix-left,
.fill-card-surface .ant-table-cell-fix-right {
  background: var(--ant-color-bg-elevated, #1f1f1f);
}

/* 暗色下 antd 表头底色（colorFillAlter）是半透明白叠层，scroll.y 固定表头时表体
   会从表头下方穿过、透出行内容——用卡面底色垫成不透明，渐变叠层保持原视觉色 */
.fill-card-surface .ant-table-header,
.fill-card-surface .ant-table-header .ant-table-cell {
  background-color: var(--ant-color-bg-elevated, #1f1f1f);
  background-image: linear-gradient(var(--ant-color-fill-alter, rgba(255, 255, 255, 0.04)), var(--ant-color-fill-alter, rgba(255, 255, 255, 0.04)));
}
`;

/** 工厂选项 */
export interface FillCardFamilyOptions {
  /**
   * 宿主暗色探测 hook：返回 { isDarkMode }（各仓 theme-context 形状）
   */
  useIsDarkMode: () => { isDarkMode: boolean };
}

export interface FillCardProps extends CardProps {
  /**
   * 是否撑满视口剩余高度（默认 true，列表页标准）。false 时卡片保持自然高度、
   * 随页面滚动，便于逐页选择。
   */
  fill?: boolean;
}

export interface FilterCardProps extends Omit<FillCardProps, 'fill'> {}

export interface FillPaneProps {
  /** 同 FillCard.fill */
  fill?: boolean;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

/**
 * 创建视口填充卡片家族（宿主注入暗色探测）
 */
export function createFillCardFamily({ useIsDarkMode }: FillCardFamilyOptions) {
  /**
   * 列表页主卡片：fill 开启时实测撑满视口剩余高度（最小 200 兜底，视口不足时回退
   * min-height 由页面滚动）。配套写法：卡片 body 已是 flex column——空态用空态
   * 组件（如 console PanelEmpty）居中；数据区包一层
   * `flex: 1, minHeight: 0, overflowY: 'auto'` 的 div 做内部滚动。
   */
  function FillCard({ fill = true, className, style, styles, ...rest }: FillCardProps) {
    const { token } = theme.useToken();
    const { isDarkMode } = useIsDarkMode();
    // ThemePack 模式下由 ConfigProvider.theme 统一控制暗色表面与描边，避免再强盖高对比 border；
    // Legacy 模式（无 data-surface-style）维持原暗色抬升卡面行为，保证兄弟仓零变化。
    const hasSurfaceStyle = typeof document !== 'undefined' && Boolean(document.documentElement.dataset.surfaceStyle);
    const useLegacyDarkSurface = isDarkMode && !hasSurfaceStyle;
    const mergedClassName = ['fill-card', className, useLegacyDarkSurface ? 'fill-card-surface' : undefined].filter(Boolean).join(' ') || undefined;
    const surfaceStyle: CSSProperties = useLegacyDarkSurface ? { background: token.colorBgElevated, border: `1px solid ${token.colorBorder}` } : {};
    const { ref, fillStyle } = useViewportFillStyle();
    if (!fill) {
      return (
        <>
          <style href='unilibs-fill-card' precedence='medium'>
            {FILL_CARD_CSS}
          </style>
          <Card className={mergedClassName} style={{ ...surfaceStyle, ...style }} styles={styles} {...rest} />
        </>
      );
    }
    const bodyStyles = { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', ...(typeof styles === 'object' ? styles.body : undefined) };
    return (
      <>
        <style href='unilibs-fill-card' precedence='medium'>
          {FILL_CARD_CSS}
        </style>
        <Card
          ref={ref}
          className={mergedClassName}
          style={{ ...fillStyle, ...surfaceStyle, display: 'flex', flexDirection: 'column', ...style }}
          styles={{ ...styles, body: bodyStyles } as CardProps['styles']}
          {...rest}
        />
      </>
    );
  }

  /**
   * 列表页查询条件卡：antd ProTable 式上下分层的上半张——紧凑内边距收纳搜索/筛选
   * 与操作按钮，与下方列表主卡之间留 8px 页面底色作视觉分隔（fill 关闭、随内容自适应）。
   */
  function FilterCard({ className, style, children, ...rest }: FilterCardProps) {
    return (
      <FillCard fill={false} className={['filter-card', className].filter(Boolean).join(' ')} style={{ marginBottom: 8, ...style }} {...rest}>
        {children}
      </FillCard>
    );
  }

  /** 非卡片形态（Tabs 面板等）的撑满容器，行为与 FillCard 对齐 */
  function FillPane({ fill = true, style, className, children }: FillPaneProps) {
    const { ref, fillStyle } = useViewportFillStyle();
    const mergedClassName = ['fill-card', className].filter(Boolean).join(' ') || undefined;
    return (
      <>
        <style href='unilibs-fill-card' precedence='medium'>
          {FILL_CARD_CSS}
        </style>
        <div ref={ref} className={mergedClassName} style={fill ? { ...fillStyle, display: 'flex', flexDirection: 'column', ...style } : style}>
          {children}
        </div>
      </>
    );
  }

  return { FillCard, FilterCard, FillPane };
}
