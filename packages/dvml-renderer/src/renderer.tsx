/**
 * DVML Renderer——渲染语义单一事实源（原方案 §19/§87）。
 * 单实现 + kit 注入：user 以 Taro 原语供件（编译期产出 H5/weapp 双端），
 * console 以 DOM 原语供件（编辑器画布）——画布所见即同一套物料语义，
 * 不存在第二套需要人肉同步的渲染器，也不存在跨系统 iframe 依赖。
 *
 * 规则（原方案 §87）：
 * - 组件不感知 Editor；editor/preview 模式经 ctx 注入（onNodePress 即编辑态）；
 * - 未知组件渲染 UnknownNode 占位，不崩整页（§52）；
 * - Layer1 协议非法的页面整体拒绝渲染（§58：不允许吞不兼容字段）。
 */
import { useContext, useEffect, useMemo, useState } from 'react';

import { bindValue, createBuiltinMaterialRegistry, normalizePage, validatePage } from '@zhenbei/unilibs-dvml-core';
import { BUILTIN_MATERIALS, asDvmlAction } from '@zhenbei/unilibs-dvml-schema';
import { useDvmlData } from './data';

import { DvmlActionsContext, DvmlKitContext } from './kit';
import { px, resolveValue, styleToCss } from './style';
import type { DvmlComponentKit, DvmlPlatformActions, DvmlTapEvent } from './kit';
import type { MaterialRegistry } from '@zhenbei/unilibs-dvml-core';
import type { ComponentManifest, DvmlDataSourceResolver, DvmlFeedItem, PageDataSource, PageNode, PageSchema, ThemeTokens } from '@zhenbei/unilibs-dvml-schema';
import type { CSSProperties, ReactNode } from 'react';

export interface DvmlRenderContext {
  /**
   * 租户定位：渲染器本体纯透传宿主（自身不消费）；宿主侧各物料按需消费——
   * contentFeed/productFeed 数据源取数、product-list/product-detail 保留物
   * RUNTIME 的 API 调用均以其圈定企业域。
   */
  enterpriseUuid?: string;
  /**
   * 路由 query 透传（product-detail 保留物料协议扩展）：宿主把当前页面路由
   * query 全量透传，物料按约定键读实例参数（v1 固定读 params.product_uuid）。
   */
  params?: Record<string, string>;
  /** 页面级类型化数据源定义（DvmlPageRenderer 从解析后的页面注入） */
  dataSources?: Record<string, PageDataSource>;
  /** 数据获取标准通道（组件唯一依赖；runtime 注真实 API，编辑器注示例数据） */
  resolveDataSource?: DvmlDataSourceResolver;
  /** editor/preview 模式的节点点击回传（选中桥）；注入即编辑态，动作不再派发 */
  onNodePress?: (nodeId: string) => void;
  /** 编辑态选中高亮（纯画布 chrome，C 端恒空） */
  selectedNodeId?: string | null;
}

interface NodeProps {
  node: PageNode;
  ctx: DvmlRenderContext;
  theme?: ThemeTokens;
  actions: DvmlPlatformActions | null;
}

function useKit(): DvmlComponentKit {
  const kit = useContext(DvmlKitContext);
  if (!kit) throw new Error('DvmlRenderer: kit 未注入（DvmlPageRenderer 外部才能用物料组件）');
  return kit;
}

// ---------- 跳转/安全 ----------

/**
 * events.tap 派发（M5 Action DSL）：runtime 触发动作；editor/preview 模式
 * 不派发（点击让位给选中桥，避免编辑时跳页）。
 */
function tapHandler(node: PageNode, ctx: DvmlRenderContext, actions: DvmlPlatformActions | null): { onClick?: (event?: DvmlTapEvent) => void } {
  if (ctx.onNodePress) return {};
  const action = asDvmlAction(node.events?.tap);
  if (!action || !actions) return {};
  return { onClick: () => actions.runAction(action) };
}

// ---------- 物料组件（单实现，kit 跨端） ----------

function renderChildren(node: PageNode, ctx: DvmlRenderContext, theme: ThemeTokens | undefined, actions: DvmlPlatformActions | null): ReactNode {
  return (node.children ?? []).map((child) => <NodeRenderer key={child.id} node={child} ctx={ctx} theme={theme} actions={actions} />);
}

function PageView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View } = useKit();
  const backgroundColor = resolveValue(node.props?.backgroundColor, theme);
  return (
    <View style={{ minHeight: '100vh', ...(typeof backgroundColor === 'string' ? { backgroundColor } : {}), ...styleToCss(node, theme) }}>
      {renderChildren(node, ctx, theme, actions)}
    </View>
  );
}

function ContainerView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View } = useKit();
  const backgroundColor = resolveValue(node.props?.backgroundColor, theme);
  return (
    <View
      style={{
        display: 'flex',
        flexDirection: node.props?.direction === 'row' ? 'row' : 'column',
        gap: px(node.props?.gap, 8),
        padding: px(node.props?.padding, 0),
        ...(typeof backgroundColor === 'string' ? { backgroundColor } : {}),
        ...styleToCss(node, theme),
      }}
    >
      {renderChildren(node, ctx, theme, actions)}
    </View>
  );
}

function GridView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View } = useKit();
  const columns = Math.min(6, Math.max(1, typeof node.props?.columns === 'number' ? node.props.columns : 4));
  const gap = typeof node.props?.gap === 'number' ? node.props.gap : 8;
  const padding = typeof node.props?.padding === 'number' ? node.props.padding : 0;
  const backgroundColor = resolveValue(node.props?.backgroundColor, theme);
  return (
    <View
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        padding: `${padding}px`,
        ...(typeof backgroundColor === 'string' ? { backgroundColor } : {}),
        ...styleToCss(node, theme),
      }}
    >
      {(node.children ?? []).map((child) => (
        <View key={child.id} style={{ width: `${100 / columns}%`, padding: `${gap / 2}px`, boxSizing: 'border-box' }}>
          <NodeRenderer node={child} ctx={ctx} theme={theme} actions={actions} />
        </View>
      ))}
    </View>
  );
}

function TextView({ node, theme }: NodeProps): ReactNode {
  const { Text } = useKit();
  const color = resolveValue(node.props?.color, theme);
  return (
    <Text
      style={{
        display: 'block',
        color: typeof color === 'string' ? color : '#333333',
        fontSize: px(node.props?.fontSize, 14),
        fontWeight: node.props?.fontWeight === 'bold' ? 'bold' : 'normal',
        textAlign: (typeof node.props?.align === 'string' ? node.props.align : 'left') as CSSProperties['textAlign'],
        ...styleToCss(node, theme),
      }}
    >
      {typeof node.props?.text === 'string' ? node.props.text : ''}
    </Text>
  );
}

function ImageView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const radius = px(node.props?.radius, 0);
  const src = typeof node.props?.src === 'string' ? node.props.src : '';
  const authored = styleToCss(node, theme);
  const style: CSSProperties = { width: '100%', borderRadius: radius, ...authored };
  if (!src) {
    return (
      <View
        style={{
          height: '120px',
          borderRadius: radius,
          backgroundColor: '#eef0f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...authored,
        }}
      >
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>图片</Text>
      </View>
    );
  }
  // 作者未显式给高度时转 widthFix（height:auto 由 SafeImage 统一注入，见其内注）。
  const fixedHeight = authored.height !== undefined && authored.height !== 'auto';
  const authoredMode = node.props?.mode === 'aspectFit' || node.props?.mode === 'widthFix' ? node.props.mode : 'aspectFill';
  const mode = fixedHeight ? authoredMode : 'widthFix';
  return <SafeImage src={src} mode={mode} style={style} label='图片' />;
}

const BUTTON_VARIANT: Record<string, CSSProperties> = {
  primary: { backgroundColor: '#1677ff', color: '#ffffff' },
  default: { backgroundColor: '#f2f3f5', color: '#333333' },
  plain: { backgroundColor: 'transparent', color: '#1677ff', border: '1px solid #1677ff' },
};

function ButtonView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const disabled = node.props?.disabled === true;
  const variant = typeof node.props?.variant === 'string' && BUTTON_VARIANT[node.props.variant] ? node.props.variant : 'primary';
  const size = node.props?.size === 'large' || node.props?.size === 'small' ? node.props.size : 'medium';
  const themePrimary = resolveValue('$theme.colors.primary', theme);
  const variantStyle: CSSProperties =
    variant === 'primary' && typeof themePrimary === 'string' ? { ...BUTTON_VARIANT.primary, backgroundColor: themePrimary } : { ...BUTTON_VARIANT[variant] };
  return (
    <View
      {...tapHandler(node, ctx, actions)}
      style={{
        ...variantStyle,
        opacity: disabled ? 0.5 : 1,
        borderRadius: '8px',
        textAlign: 'center',
        padding: size === 'large' ? '12px 0' : size === 'small' ? '6px 0' : '9px 0',
        ...styleToCss(node, theme),
      }}
    >
      <Text style={{ color: variantStyle.color, fontSize: size === 'large' ? '16px' : size === 'small' ? '12px' : '14px' }}>
        {typeof node.props?.text === 'string' ? node.props.text : '按钮'}
      </Text>
    </View>
  );
}

function SpacerView({ node, theme }: NodeProps): ReactNode {
  const { View } = useKit();
  return <View style={{ height: px(node.props?.height, 16), ...styleToCss(node, theme) }} />;
}

const BANNER_HEIGHT = '150px';

/**
 * 富文本 V1 极简消毒：剔除脚本类节点、内联事件与 javascript: URL。
 * 信任边界：页面 JSON 由企业管理员经 console 发布，但仍不做 eval 级信任；
 * 正则消毒覆盖常见注入面，深度清洗待 V2（服务端发布时消毒）。
 */
export function sanitizeHtml(html: string): string {
  return html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)\b[^>]*\/?\s*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*('|")\s*javascript:[^"']*\2/gi, '$1="#"');
}

/**
 * 跨端图片兜底（原方案 §52 不崩整页精神的图片版）：加载失败或 src 为空时
 * 渲染灰底占位，避免破图白块/塌陷；label 为空则只出灰底。src 变更后重试。
 */
function SafeImage({ src, mode, style, label }: { src: string; mode?: 'aspectFill' | 'aspectFit' | 'widthFix'; style?: CSSProperties; label?: string }): ReactNode {
  const { View, Text, Image } = useKit();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) {
    return (
      <View
        style={{
          minHeight: 40,
          backgroundColor: '#eef0f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...style,
        }}
      >
        {label ? <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>{label}</Text> : null}
      </View>
    );
  }
  // widthFix 契约 = 宽随容器、高按原图比例。Taro H5 的 taro-image-core 自带
  // 320×240 元素级默认盒，该运行时 widthfix 类压不掉它，必须内联 height:auto
  // （2026-09-15 实测：商品卡封面/窄屏图片列被拉出大片盒内空白）；
  // DOM kit 的 widthFix 本就映射 height:auto，编辑器画布与运行时表现一致。
  const effectiveStyle = mode === 'widthFix' && (style?.height === undefined || style.height === null) ? { ...style, height: 'auto' } : style;
  return <Image src={src} mode={mode} style={effectiveStyle} onError={() => setFailed(true)} />;
}

function BannerView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text, Swiper, SwiperItem } = useKit();
  const rawItems = node.props?.items;
  const items = Array.isArray(rawItems) ? (rawItems as Array<Record<string, unknown>>).filter((item) => item && typeof item === 'object') : [];
  const radius = px(node.props?.radius, 0);
  if (items.length === 0) {
    return (
      <View
        style={{
          height: BANNER_HEIGHT,
          margin: '12px',
          borderRadius: radius,
          backgroundColor: '#eef0f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...styleToCss(node, theme),
        }}
      >
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>轮播图</Text>
      </View>
    );
  }
  return (
    <View style={{ margin: '12px', borderRadius: radius, overflow: 'hidden', ...styleToCss(node, theme) }}>
      <Swiper
        autoplay={node.props?.autoplay !== false}
        interval={typeof node.props?.interval === 'number' ? node.props.interval : 5000}
        circular
        indicatorDots
        style={{ height: BANNER_HEIGHT }}
      >
        {items.map((item, index) => (
          <SwiperItem
            key={index}
            onClick={() => {
              if (!ctx.onNodePress && actions && typeof item.url === 'string' && item.url) actions.openExternalUrl(item.url);
            }}
          >
            <SafeImage src={typeof item.image === 'string' ? item.image : ''} mode='aspectFill' style={{ width: '100%', height: BANNER_HEIGHT }} label={`轮播图 ${index + 1}`} />
          </SwiperItem>
        ))}
      </Swiper>
    </View>
  );
}

/** 内容卡片视觉（content-list 条目与 content-card 物料共用同一跨端实现） */
function FeedCard({ item, showSummary, coverHeight, onPress }: { item: DvmlFeedItem; showSummary: boolean; coverHeight: number; onPress?: () => void }): ReactNode {
  const { View, Text } = useKit();
  return (
    <View
      onClick={onPress}
      style={{
        display: 'flex',
        overflow: 'hidden',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        marginBottom: '8px',
      }}
    >
      <SafeImage src={item.coverUrl ?? ''} mode='aspectFill' style={{ width: '96px', height: `${coverHeight}px`, flexShrink: 0 }} />
      <View style={{ flex: 1, padding: '10px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <Text style={{ color: '#333333', fontSize: '15px', fontWeight: 'bold' }}>{item.title}</Text>
        {showSummary && item.summary ? <Text style={{ color: '#8a919c', fontSize: '12px', marginTop: '4px' }}>{item.summary}</Text> : null}
      </View>
    </View>
  );
}

function ContentCardView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View } = useKit();
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const summary = typeof node.props?.summary === 'string' ? node.props.summary : '';
  const coverUrl = typeof node.props?.coverUrl === 'string' ? node.props.coverUrl : '';
  const coverHeight = typeof node.props?.coverHeight === 'number' ? node.props.coverHeight : 120;
  return (
    <View style={{ margin: '12px', ...styleToCss(node, theme) }} {...tapHandler(node, ctx, actions)}>
      <FeedCard
        item={{ contentItemUuid: '', itemType: 'content', title, summary, coverUrl, shareUuid: '', publishedAt: null }}
        showSummary={Boolean(summary)}
        coverHeight={coverHeight}
      />
    </View>
  );
}

/** request 数据源响应 → 渲染条目：接受顶层数组或 {items:[…]} 信封，字段宽松容错 */
export function normalizeRequestItems(payload: unknown): Array<DvmlFeedItem> {
  const raw = Array.isArray(payload)
    ? payload
    : payload !== null && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)
      ? (payload as { items: Array<unknown> }).items
      : null;
  if (raw === null) {
    throw new Error('request 数据源响应须为数组或 {items:[…]}');
  }
  return raw.map((entry, index) => {
    const record = entry !== null && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};
    const title = typeof record.title === 'string' ? record.title : '';
    const url = typeof record.url === 'string' && record.url ? record.url : null;
    return {
      contentItemUuid: typeof record.id === 'string' ? record.id : (url ?? `req-${index}`),
      itemType: 'link',
      title,
      summary: typeof record.summary === 'string' ? record.summary : null,
      coverUrl: typeof record.coverUrl === 'string' ? record.coverUrl : null,
      shareUuid: '',
      publishedAt: typeof record.publishedAt === 'string' ? record.publishedAt : null,
      url,
      // 商品字段（goods-list 消费；宽松容错，缺省 null）
      price: typeof record.price === 'string' && record.price ? record.price : null,
      originalPrice: typeof record.originalPrice === 'string' && record.originalPrice ? record.originalPrice : null,
      salesText: typeof record.salesText === 'string' && record.salesText ? record.salesText : null,
      badge: typeof record.badge === 'string' && record.badge ? record.badge : null,
    };
  });
}

/** 数据绑定列表：contentFeed 与通用 request 数据源共用渲染，状态机走数据获取标准 */
function DataListView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  // 绑定契约在 node.data.source（§21）；props.source 兼容历史画布产物，缺省键 contentFeed
  const sourceKey =
    typeof node.data?.source === 'string' && node.data.source ? node.data.source : typeof node.props?.source === 'string' && node.props.source ? node.props.source : 'contentFeed';
  const columns = node.props?.columns === 2 ? 2 : 1;
  const showSummary = node.props?.showSummary !== false;
  const emptyText = typeof node.props?.emptyText === 'string' ? node.props.emptyText : '暂无内容';
  const definition: PageDataSource | undefined = ctx.dataSources?.[sourceKey];
  const snapshot = useDvmlData(definition, ctx.resolveDataSource);
  const items = snapshot.data;

  const onPressItem = (item: DvmlFeedItem) => {
    if (ctx.onNodePress) return;
    if (item.shareUuid) {
      actions?.openContentItem(item);
    } else if (item.url) {
      actions?.openExternalUrl(item.url);
    }
  };

  return (
    <View style={{ padding: '0 12px', ...styleToCss(node, theme) }} {...tapHandler(node, ctx, actions)}>
      {snapshot.status === 'loading' ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }}>
          <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>加载中…</Text>
        </View>
      ) : snapshot.status === 'error' ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }} onClick={snapshot.retry}>
          <Text style={{ color: '#c0483d', fontSize: '12px' }}>加载失败，点击重试</Text>
        </View>
      ) : snapshot.status === 'empty' || !items || items.length === 0 ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }}>
          <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>{emptyText}</Text>
        </View>
      ) : (
        <View style={{ display: 'flex', flexWrap: 'wrap', margin: '0 -4px' }}>
          {items.map((item) => (
            <View key={item.contentItemUuid || item.shareUuid} style={{ width: `${100 / columns}%`, padding: '0 4px', boxSizing: 'border-box' }}>
              <FeedCard item={item} showSummary={showSummary} coverHeight={columns === 2 ? 80 : 96} onPress={() => onPressItem(item)} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function DividerView({ node, theme }: NodeProps): ReactNode {
  const { View } = useKit();
  const margin = px(node.props?.margin, 12);
  const color = typeof node.props?.color === 'string' ? node.props.color : '#eeeeee';
  return <View style={{ height: 1, backgroundColor: color, margin: `${margin}px 12px`, ...styleToCss(node, theme) }} />;
}

function SectionTitleView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const subtitle = typeof node.props?.subtitle === 'string' ? node.props.subtitle : '';
  const moreText = typeof node.props?.moreText === 'string' ? node.props.moreText : '';
  const accent = resolveValue(node.props?.accent, theme);
  const accentColor = typeof accent === 'string' ? accent : '#1677ff';
  return (
    <View
      style={{
        margin: '12px 12px 4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <View style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <View style={{ display: 'flex', alignItems: 'center' }}>
          <View style={{ width: 4, height: 16, borderRadius: 2, backgroundColor: accentColor, marginRight: '8px' }} />
          <Text style={{ color: '#333333', fontSize: '16px', fontWeight: 'bold' }}>{title}</Text>
        </View>
        {subtitle ? <Text style={{ color: '#8a919c', fontSize: '12px', marginTop: '4px', marginLeft: '12px' }}>{subtitle}</Text> : null}
      </View>
      {moreText ? <Text style={{ color: '#9aa3ad', fontSize: '12px', marginLeft: '8px', flexShrink: 0 }}>{moreText}</Text> : null}
    </View>
  );
}

function VideoView({ node, theme }: NodeProps): ReactNode {
  const { View, Text, Video } = useKit();
  const src = typeof node.props?.src === 'string' ? node.props.src : '';
  const poster = typeof node.props?.poster === 'string' ? node.props.poster : '';
  const height = px(node.props?.height, 200);
  const radius = px(node.props?.radius, 0);
  const wrapStyle: CSSProperties = { margin: '12px', ...styleToCss(node, theme) };
  if (!src) {
    return (
      <View
        style={{
          ...wrapStyle,
          height: `${height}px`,
          borderRadius: radius,
          backgroundColor: '#eef0f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>视频</Text>
      </View>
    );
  }
  return (
    <View style={wrapStyle}>
      <Video src={src} poster={poster || undefined} style={{ width: '100%', height: `${height}px`, borderRadius: radius, display: 'block', backgroundColor: '#000000' }} />
    </View>
  );
}

function NoticeBarView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const text = typeof node.props?.text === 'string' ? node.props.text : '';
  const backgroundColor = typeof node.props?.backgroundColor === 'string' ? node.props.backgroundColor : '#fff7e6';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#d46b08';
  return (
    <View
      style={{
        margin: '12px',
        padding: '8px 12px',
        borderRadius: '6px',
        backgroundColor,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        ...styleToCss(node, theme),
      }}
    >
      {text ? <Text style={{ color, fontSize: '11px', border: `1px solid ${color}`, borderRadius: '4px', padding: '0 4px', marginRight: '8px', flexShrink: 0 }}>通知</Text> : null}
      <Text style={{ color, fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</Text>
    </View>
  );
}

function CountdownView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  // 端内本地时钟倒计时（weapp 无 window，setInterval 走全局）；endAt 非法时给设置提示
  const [now, setNow] = useState(() => Date.now());
  const rawEnd = node.props?.endAt;
  const endAt = typeof rawEnd === 'number' ? rawEnd : typeof rawEnd === 'string' && rawEnd ? Date.parse(rawEnd) : Number.NaN;
  useEffect(() => {
    if (!Number.isFinite(endAt) || endAt <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endAt]);
  const accent = resolveValue(node.props?.accent, theme);
  const accentColor = typeof accent === 'string' ? accent : '#1677ff';
  const label = typeof node.props?.label === 'string' ? node.props.label : '';
  if (!Number.isFinite(endAt)) {
    return (
      <View style={{ margin: '12px', display: 'flex', alignItems: 'center', ...styleToCss(node, theme) }}>
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>倒计时（未设置截止时间）</Text>
      </View>
    );
  }
  const totalSeconds = Math.max(0, Math.floor((endAt - now) / 1000));
  const cell = (value: number, suffix: string) => (
    <View style={{ display: 'flex', alignItems: 'center', marginLeft: '6px' }}>
      <Text
        style={{
          minWidth: '24px',
          padding: '2px 6px',
          borderRadius: '4px',
          backgroundColor: accentColor,
          color: '#ffffff',
          fontSize: '14px',
          fontWeight: 'bold',
          textAlign: 'center',
        }}
      >
        {String(value).padStart(2, '0')}
      </Text>
      <Text style={{ color: '#8a919c', fontSize: '11px', marginLeft: '2px' }}>{suffix}</Text>
    </View>
  );
  return (
    <View style={{ margin: '12px', display: 'flex', alignItems: 'center', ...styleToCss(node, theme) }}>
      {label ? <Text style={{ color: '#333333', fontSize: '13px', marginRight: '2px' }}>{label}</Text> : null}
      {cell(Math.floor(totalSeconds / 86400), '天')}
      {cell(Math.floor((totalSeconds % 86400) / 3600), '时')}
      {cell(Math.floor((totalSeconds % 3600) / 60), '分')}
      {cell(totalSeconds % 60, '秒')}
    </View>
  );
}

function RichTextView({ node, theme }: NodeProps): ReactNode {
  const { View, Text, RichText } = useKit();
  const html = typeof node.props?.html === 'string' ? node.props.html : '';
  const radius = px(node.props?.radius, 0);
  if (!html.trim()) {
    return (
      <View
        style={{
          margin: '12px',
          padding: '12px',
          borderRadius: radius,
          backgroundColor: '#eef0f3',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...styleToCss(node, theme),
        }}
      >
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>富文本</Text>
      </View>
    );
  }
  return (
    <RichText
      html={sanitizeHtml(html)}
      style={{ margin: '12px', fontSize: '14px', lineHeight: '22px', color: '#333333', wordBreak: 'break-word', borderRadius: radius, ...styleToCss(node, theme) }}
    />
  );
}

function TagGroupView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const tags = Array.isArray(node.props?.tags) ? node.props.tags.filter((t): t is string => typeof t === 'string' && !!t.trim()) : [];
  const color = typeof node.props?.color === 'string' ? node.props.color : '#1677ff';
  const background = typeof node.props?.background === 'string' ? node.props.background : '#e8f1ff';
  if (tags.length === 0) {
    return (
      <View style={{ margin: '12px', padding: '12px', backgroundColor: '#eef0f3', borderRadius: '6px', display: 'flex', justifyContent: 'center', ...styleToCss(node, theme) }}>
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>标签组（未配置）</Text>
      </View>
    );
  }
  return (
    <View style={{ margin: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px', ...styleToCss(node, theme) }}>
      {tags.map((tag, index) => (
        <Text key={index} style={{ color, backgroundColor: background, fontSize: '12px', padding: '2px 8px', borderRadius: '4px' }}>
          {tag}
        </Text>
      ))}
    </View>
  );
}

function BulletListView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const items = Array.isArray(node.props?.items) ? node.props.items.filter((t): t is string => typeof t === 'string' && !!t.trim()) : [];
  const ordered = node.props?.ordered === true;
  const color = typeof node.props?.color === 'string' ? node.props.color : '#333333';
  return (
    <View style={{ margin: '12px', display: 'flex', flexDirection: 'column', gap: '6px', ...styleToCss(node, theme) }}>
      {items.map((item, index) => (
        <View key={index} style={{ display: 'flex', alignItems: 'flex-start' }}>
          <Text style={{ color, fontSize: '13px', lineHeight: '20px', marginRight: '6px', flexShrink: 0 }}>{ordered ? `${index + 1}.` : '•'}</Text>
          <Text style={{ color, fontSize: '13px', lineHeight: '20px' }}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

function ProgressView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const percent = Math.min(100, Math.max(0, typeof node.props?.percent === 'number' ? node.props.percent : 0));
  const color = typeof node.props?.color === 'string' ? node.props.color : '#1677ff';
  const trackColor = typeof node.props?.trackColor === 'string' ? node.props.trackColor : '#eef0f3';
  const heightNum = typeof node.props?.height === 'number' ? node.props.height : 8;
  const height = `${heightNum}px`;
  const showText = node.props?.showText !== false;
  const bar = (
    <View style={{ flex: 1, minWidth: 0, height: `${height}px`, borderRadius: `${heightNum / 2}px`, backgroundColor: trackColor, overflow: 'hidden' }}>
      <View style={{ width: `${percent}%`, height: '100%', borderRadius: `${heightNum / 2}px`, backgroundColor: color }} />
    </View>
  );
  return (
    <View style={{ margin: '12px', display: 'flex', alignItems: 'center', gap: '8px', ...styleToCss(node, theme) }}>
      {bar}
      {showText ? <Text style={{ color: '#8a919c', fontSize: '12px', flexShrink: 0 }}>{percent}%</Text> : null}
    </View>
  );
}

function StepsView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const items = Array.isArray(node.props?.items) ? node.props.items.filter((t): t is string => typeof t === 'string' && !!t.trim()) : [];
  const current = typeof node.props?.current === 'number' ? node.props.current : 0;
  const vertical = node.props?.direction === 'vertical';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#1677ff';
  if (items.length < 2) {
    return (
      <View style={{ margin: '12px', padding: '12px', backgroundColor: '#eef0f3', borderRadius: '6px', display: 'flex', justifyContent: 'center', ...styleToCss(node, theme) }}>
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>步骤条（至少两步）</Text>
      </View>
    );
  }
  const dot = (index: number, reached: boolean) => (
    <Text
      style={{
        width: '20px',
        height: '20px',
        borderRadius: '10px',
        backgroundColor: reached ? color : '#eef0f3',
        color: reached ? '#ffffff' : '#9aa3ad',
        fontSize: '11px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {index + 1}
    </Text>
  );
  const line = (reached: boolean) => (
    <View
      style={
        vertical
          ? { width: '2px', flex: 1, minHeight: '20px', marginLeft: '9px', backgroundColor: reached ? color : '#e3e8ef' }
          : { height: '2px', flex: 1, marginTop: '9px', backgroundColor: reached ? color : '#e3e8ef' }
      }
    />
  );
  if (vertical) {
    return (
      <View style={{ margin: '12px', display: 'flex', flexDirection: 'column', ...styleToCss(node, theme) }}>
        {items.map((item, index) => (
          <View key={index} style={{ display: 'flex', flexDirection: 'row', height: index === items.length - 1 ? 'auto' : '48px' }}>
            <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {dot(index, index <= current)}
              {index < items.length - 1 ? line(index < current) : null}
            </View>
            <Text style={{ color: index <= current ? '#333333' : '#9aa3ad', fontSize: '13px', marginLeft: '8px', marginTop: '2px' }}>{item}</Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={{ margin: '12px', display: 'flex', flexDirection: 'row', alignItems: 'flex-start', ...styleToCss(node, theme) }}>
      {items.map((item, index) => (
        <View key={index} style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', flex: index < items.length - 1 ? 1 : '0 0 auto', minWidth: 0 }}>
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
            {dot(index, index <= current)}
            <Text style={{ color: index <= current ? '#333333' : '#9aa3ad', fontSize: '11px', marginTop: '4px', whiteSpace: 'nowrap' }}>{item}</Text>
          </View>
          {index < items.length - 1 ? line(index < current) : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

/** 折叠面板：V1 同时可展开多项（each-toggle），展开状态为组件内临时 UI 态，不进 Page JSON */
function CollapseView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const [openSet, setOpenSet] = useState<Set<number>>(() => new Set([0]));
  const items = Array.isArray(node.props?.items) ? (node.props.items as Array<Record<string, unknown>>).filter((item) => item && typeof item === 'object') : [];
  const toggle = (index: number) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };
  if (items.length === 0) {
    return (
      <View style={{ margin: '12px', padding: '12px', backgroundColor: '#eef0f3', borderRadius: '6px', display: 'flex', justifyContent: 'center', ...styleToCss(node, theme) }}>
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>折叠面板（未配置）</Text>
      </View>
    );
  }
  return (
    <View style={{ margin: '12px', display: 'flex', flexDirection: 'column', gap: '8px', ...styleToCss(node, theme) }}>
      {items.map((item, index) => {
        const title = typeof item.title === 'string' ? item.title : `面板 ${index + 1}`;
        const content = typeof item.content === 'string' ? item.content : '';
        const open = openSet.has(index);
        return (
          <View key={index} style={{ borderRadius: '8px', backgroundColor: '#f6f7f9', overflow: 'hidden' }}>
            <View style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px' }} onClick={() => toggle(index)}>
              <Text style={{ color: '#333333', fontSize: '14px', fontWeight: 'bold' }}>{title}</Text>
              <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>{open ? '▴' : '▾'}</Text>
            </View>
            {open && content ? (
              <View style={{ padding: '0 12px 10px' }}>
                <Text style={{ color: '#666666', fontSize: '13px', lineHeight: '20px' }}>{content}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function CouponView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const amount = typeof node.props?.amount === 'string' ? node.props.amount : '';
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const condition = typeof node.props?.condition === 'string' ? node.props.condition : '';
  const buttonText = typeof node.props?.buttonText === 'string' && node.props.buttonText ? node.props.buttonText : '立即领取';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#ff4d4f';
  return (
    <View
      style={{
        margin: '12px',
        borderRadius: '8px',
        border: `1px solid ${color}`,
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <View style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
        <Text style={{ color, fontSize: '20px', fontWeight: 'bold' }}>{amount}</Text>
        {condition ? <Text style={{ color: '#8a919c', fontSize: '10px', marginTop: '2px' }}>{condition}</Text> : null}
      </View>
      <View style={{ width: 0, alignSelf: 'stretch', borderLeft: `1px dashed ${color}`, margin: '8px 0' }} />
      <View style={{ flex: 1, minWidth: 0, padding: '12px 10px 12px 12px', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#333333', fontSize: '14px', fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</Text>
        <View style={{ backgroundColor: color, borderRadius: '14px', padding: '5px 12px', marginLeft: '8px', flexShrink: 0 }}>
          <Text style={{ color: '#ffffff', fontSize: '12px' }}>{buttonText}</Text>
        </View>
      </View>
    </View>
  );
}

function StatRowView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const stats = Array.isArray(node.props?.stats) ? (node.props.stats as Array<Record<string, unknown>>).filter((item) => item && typeof item === 'object') : [];
  const color = typeof node.props?.color === 'string' ? node.props.color : '#1677ff';
  if (stats.length === 0) {
    return (
      <View style={{ margin: '12px', padding: '12px', backgroundColor: '#eef0f3', borderRadius: '6px', display: 'flex', justifyContent: 'center', ...styleToCss(node, theme) }}>
        <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>数据行（未配置）</Text>
      </View>
    );
  }
  return (
    <View style={{ margin: '12px', display: 'flex', flexDirection: 'row', ...styleToCss(node, theme) }}>
      {stats.map((item, index) => (
        <View key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
          <Text style={{ color, fontSize: '20px', fontWeight: 'bold' }}>{typeof item.value === 'string' ? item.value : ''}</Text>
          <Text style={{ color: '#8a919c', fontSize: '12px', marginTop: '2px' }}>{typeof item.label === 'string' ? item.label : ''}</Text>
        </View>
      ))}
    </View>
  );
}

function ContactBarView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const phone = typeof node.props?.phone === 'string' ? node.props.phone : '';
  const address = typeof node.props?.address === 'string' ? node.props.address : '';
  const hours = typeof node.props?.hours === 'string' ? node.props.hours : '';
  const backgroundColor = typeof node.props?.backgroundColor === 'string' ? node.props.backgroundColor : '#f6f7f9';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#333333';
  return (
    <View
      style={{
        margin: '12px',
        padding: '14px 12px',
        borderRadius: '8px',
        backgroundColor,
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      {phone ? <Text style={{ color, fontSize: '15px', fontWeight: 'bold' }}>电话：{phone}</Text> : null}
      {address ? <Text style={{ color: '#666666', fontSize: '12px', lineHeight: '18px' }}>地址：{address}</Text> : null}
      {hours ? <Text style={{ color: '#8a919c', fontSize: '12px' }}>营业时间：{hours}</Text> : null}
    </View>
  );
}

/** 价格行（price 物料与商品卡/购买栏共用）：前缀 + 现价 + 划线价 */
function PriceLine({
  price,
  prefix,
  originalPrice,
  size = 20,
  color = '#ff4d4f',
}: {
  price: string;
  prefix?: string;
  originalPrice?: string | null;
  size?: number;
  color?: string;
}): ReactNode {
  const { View, Text } = useKit();
  if (!price) return null;
  return (
    <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: '6px' }}>
      {prefix ? <Text style={{ color, fontSize: `${Math.max(10, size - 8)}px` }}>{prefix}</Text> : null}
      <Text style={{ color, fontSize: `${size}px`, fontWeight: 'bold' }}>{price}</Text>
      {originalPrice ? <Text style={{ color: '#9aa3ad', fontSize: `${Math.max(10, size - 8)}px`, textDecoration: 'line-through' }}>{originalPrice}</Text> : null}
    </View>
  );
}

/** 星级行（rating 物料与评价卡共用）：四舍五入到整数星 + 空星补齐 */
function RatingLine({ value, size = 14, color = '#faad14' }: { value: number; size?: number; color?: string }): ReactNode {
  const { Text } = useKit();
  const rounded = Math.min(5, Math.max(0, Math.round(value)));
  return (
    <Text style={{ fontSize: `${size}px`, letterSpacing: '1px', color }}>
      {'★'.repeat(rounded)}
      <Text style={{ color: '#d9d9d9' }}>{'★'.repeat(5 - rounded)}</Text>
    </Text>
  );
}

function PriceView({ node, theme }: NodeProps): ReactNode {
  const { View } = useKit();
  const price = typeof node.props?.price === 'string' ? node.props.price : '';
  const prefix = typeof node.props?.prefix === 'string' ? node.props.prefix : '';
  const originalPrice = typeof node.props?.originalPrice === 'string' ? node.props.originalPrice : '';
  const size = typeof node.props?.size === 'number' ? node.props.size : 20;
  const color = typeof node.props?.color === 'string' ? node.props.color : '#ff4d4f';
  return (
    <View style={{ margin: '12px', ...styleToCss(node, theme) }}>
      <PriceLine price={price} prefix={prefix} originalPrice={originalPrice} size={size} color={color} />
    </View>
  );
}

function RatingView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const value = typeof node.props?.value === 'number' ? node.props.value : 5;
  const count = typeof node.props?.count === 'number' ? node.props.count : 0;
  const size = typeof node.props?.size === 'number' ? node.props.size : 14;
  const color = typeof node.props?.color === 'string' ? node.props.color : '#faad14';
  return (
    <View style={{ margin: '12px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '6px', ...styleToCss(node, theme) }}>
      <RatingLine value={value} size={size} color={color} />
      {count > 0 ? <Text style={{ color: '#9aa3ad', fontSize: `${Math.max(10, size - 3)}px` }}>{count} 条评价</Text> : null}
    </View>
  );
}

function GoodsCardView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const src = typeof node.props?.src === 'string' ? node.props.src : '';
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const price = typeof node.props?.price === 'string' ? node.props.price : '';
  const originalPrice = typeof node.props?.originalPrice === 'string' ? node.props.originalPrice : '';
  const salesText = typeof node.props?.salesText === 'string' ? node.props.salesText : '';
  const badge = typeof node.props?.badge === 'string' ? node.props.badge : '';
  const badgeColor = typeof node.props?.badgeColor === 'string' ? node.props.badgeColor : '#ff4d4f';
  const radius = px(node.props?.radius, 8);
  return (
    <View
      style={{
        margin: '12px',
        borderRadius: radius,
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <SafeImage src={src} mode='widthFix' style={{ width: '100%' }} />
      <View style={{ padding: '8px 10px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {badge ? (
          <View style={{ display: 'flex' }}>
            <Text style={{ color: '#ffffff', backgroundColor: badgeColor, fontSize: '10px', padding: '1px 6px', borderRadius: '3px' }}>{badge}</Text>
          </View>
        ) : null}
        <Text style={{ color: '#333333', fontSize: '14px', lineHeight: '19px' }}>{title}</Text>
        <PriceLine price={price} originalPrice={originalPrice} size={16} color={badgeColor} />
        {salesText ? <Text style={{ color: '#9aa3ad', fontSize: '11px' }}>{salesText}</Text> : null}
      </View>
    </View>
  );
}

/** 商品列表：request 数据源（节点 data.source，props.source 兜底同 content-list 契约） */
function GoodsListView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const sourceKey = (typeof node.data?.source === 'string' ? node.data.source : undefined) ?? (typeof node.props?.source === 'string' ? node.props.source : 'goodsFeed');
  const definition = ctx.dataSources?.[sourceKey];
  const columns = node.props?.columns === 1 ? 1 : 2;
  const showSales = node.props?.showSales !== false;
  const emptyText = typeof node.props?.emptyText === 'string' ? node.props.emptyText : '暂无商品';
  const snapshot = useDvmlData(definition, ctx.resolveDataSource);
  const items = snapshot.status === 'success' ? snapshot.data : [];

  const onPressItem = (item: DvmlFeedItem) => {
    if (ctx.onNodePress) return;
    if (item.url) {
      actions?.openExternalUrl(item.url);
    }
  };

  const renderCard = (item: DvmlFeedItem, index: number) => (
    <View
      key={item.contentItemUuid || index}
      style={{
        width: `${100 / columns}%`,
        padding: columns === 2 ? '0 4px' : '0',
        boxSizing: 'border-box',
        marginBottom: '8px',
      }}
      onClick={() => onPressItem(item)}
    >
      <View style={{ borderRadius: '8px', backgroundColor: '#ffffff', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <SafeImage src={item.coverUrl ?? ''} mode='widthFix' style={{ width: '100%' }} />
        <View style={{ padding: '8px 10px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {item.badge ? (
            <View style={{ display: 'flex' }}>
              <Text style={{ color: '#ffffff', backgroundColor: '#ff4d4f', fontSize: '10px', padding: '1px 6px', borderRadius: '3px' }}>{item.badge}</Text>
            </View>
          ) : null}
          <Text style={{ color: '#333333', fontSize: '14px', lineHeight: '19px' }}>{item.title}</Text>
          <PriceLine price={item.price ?? ''} originalPrice={item.originalPrice} size={16} />
          {showSales && item.salesText ? <Text style={{ color: '#9aa3ad', fontSize: '11px' }}>{item.salesText}</Text> : null}
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ padding: '0 8px', ...styleToCss(node, theme) }} {...tapHandler(node, ctx, actions)}>
      {snapshot.status === 'loading' ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }}>
          <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>加载中…</Text>
        </View>
      ) : snapshot.status === 'error' ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }} onClick={snapshot.retry}>
          <Text style={{ color: '#c0483d', fontSize: '12px' }}>加载失败，点击重试</Text>
        </View>
      ) : snapshot.status === 'empty' || !items || items.length === 0 ? (
        <View style={{ padding: '24px 0', textAlign: 'center' }}>
          <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>{emptyText}</Text>
        </View>
      ) : (
        <View style={{ display: 'flex', flexWrap: 'wrap', margin: '0 -4px' }}>{items.map((item, index) => renderCard(item, index))}</View>
      )}
    </View>
  );
}

function ReviewCardView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const avatar = typeof node.props?.avatar === 'string' ? node.props.avatar : '';
  const nickname = typeof node.props?.nickname === 'string' ? node.props.nickname : '';
  const rating = typeof node.props?.rating === 'number' ? node.props.rating : 5;
  const content = typeof node.props?.content === 'string' ? node.props.content : '';
  const timeText = typeof node.props?.timeText === 'string' ? node.props.timeText : '';
  const radius = px(node.props?.radius, 8);
  return (
    <View
      style={{
        margin: '12px',
        padding: '12px',
        borderRadius: radius,
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
        <SafeImage src={avatar} mode='aspectFill' style={{ width: '32px', height: '32px', borderRadius: '16px', flexShrink: 0 }} />
        <View style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <Text style={{ color: '#333333', fontSize: '13px', fontWeight: 'bold' }}>{nickname}</Text>
          {timeText ? <Text style={{ color: '#9aa3ad', fontSize: '11px' }}>{timeText}</Text> : null}
        </View>
        <RatingLine value={rating} size={12} />
      </View>
      <Text style={{ color: '#666666', fontSize: '13px', lineHeight: '19px' }}>{content}</Text>
    </View>
  );
}

function BuyBarView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const price = typeof node.props?.price === 'string' ? node.props.price : '';
  const pricePrefix = typeof node.props?.pricePrefix === 'string' ? node.props.pricePrefix : '';
  const secondaryText = typeof node.props?.secondaryText === 'string' && node.props.secondaryText ? node.props.secondaryText : '加入购物车';
  const primaryText = typeof node.props?.primaryText === 'string' && node.props.primaryText ? node.props.primaryText : '立即购买';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#ff4d4f';
  return (
    <View
      style={{
        margin: '12px',
        padding: '10px 12px',
        borderRadius: '10px',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '8px',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      {price ? (
        <View style={{ flex: 1, minWidth: 0 }}>
          <PriceLine price={price} prefix={pricePrefix} size={20} color={color} />
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={{ padding: '8px 14px', borderRadius: '18px', border: `1px solid ${color}`, flexShrink: 0 }}>
        <Text style={{ color, fontSize: '13px' }}>{secondaryText}</Text>
      </View>
      <View style={{ padding: '8px 14px', borderRadius: '18px', backgroundColor: color, flexShrink: 0 }}>
        <Text style={{ color: '#ffffff', fontSize: '13px' }}>{primaryText}</Text>
      </View>
    </View>
  );
}

function SearchBarView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const placeholder = typeof node.props?.placeholder === 'string' && node.props.placeholder ? node.props.placeholder : '搜索商品';
  const buttonText = typeof node.props?.buttonText === 'string' ? node.props.buttonText : '';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#ff4d4f';
  return (
    <View
      style={{
        margin: '12px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: '8px',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <View
        style={{
          flex: 1,
          minWidth: 0,
          padding: '8px 12px',
          borderRadius: '18px',
          backgroundColor: '#f2f3f5',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <Text style={{ color: '#9aa3ad', fontSize: '13px' }}>⌕</Text>
        <Text style={{ color: '#9aa3ad', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{placeholder}</Text>
      </View>
      {buttonText ? (
        <View style={{ padding: '7px 14px', borderRadius: '16px', backgroundColor: color, flexShrink: 0 }}>
          <Text style={{ color: '#ffffff', fontSize: '13px' }}>{buttonText}</Text>
        </View>
      ) : null}
    </View>
  );
}

function MemberCardView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const subtitle = typeof node.props?.subtitle === 'string' ? node.props.subtitle : '';
  const buttonText = typeof node.props?.buttonText === 'string' && node.props.buttonText ? node.props.buttonText : '立即开通';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#1f1f27';
  const accent = typeof node.props?.accent === 'string' ? node.props.accent : '#f7c873';
  const radius = px(node.props?.radius, 10);
  return (
    <View
      style={{
        margin: '12px',
        padding: '12px 14px',
        borderRadius: radius,
        backgroundColor: color,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <View style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
        <Text style={{ color: accent, fontSize: '15px', fontWeight: 'bold' }}>{title}</Text>
        {subtitle ? <Text style={{ color: '#ffffff', fontSize: '11px', marginTop: '3px', opacity: 0.85 }}>{subtitle}</Text> : null}
      </View>
      <View style={{ padding: '6px 14px', borderRadius: '14px', backgroundColor: accent, marginLeft: '8px', flexShrink: 0 }}>
        <Text style={{ color, fontSize: '12px', fontWeight: 'bold' }}>{buttonText}</Text>
      </View>
    </View>
  );
}

function ImageTextView({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const src = typeof node.props?.src === 'string' ? node.props.src : '';
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  const summary = typeof node.props?.summary === 'string' ? node.props.summary : '';
  const direction = node.props?.direction === 'right' ? 'row-reverse' : 'row';
  const radius = px(node.props?.radius, 8);
  return (
    <View
      style={{
        margin: '12px',
        display: 'flex',
        flexDirection: direction,
        gap: '10px',
        alignItems: 'center',
        ...styleToCss(node, theme),
      }}
      {...tapHandler(node, ctx, actions)}
    >
      <SafeImage src={src} mode='aspectFill' style={{ width: '110px', height: '82px', borderRadius: radius, flexShrink: 0 }} />
      <View style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Text style={{ color: '#333333', fontSize: '15px', fontWeight: 'bold' }}>{title}</Text>
        {summary ? <Text style={{ color: '#8a919c', fontSize: '12px', marginTop: '4px', lineHeight: '18px' }}>{summary}</Text> : null}
      </View>
    </View>
  );
}

function FooterView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const company = typeof node.props?.company === 'string' ? node.props.company : '';
  const text = typeof node.props?.text === 'string' ? node.props.text : '';
  const backgroundColor = typeof node.props?.backgroundColor === 'string' ? node.props.backgroundColor : '#f6f7f9';
  const color = typeof node.props?.color === 'string' ? node.props.color : '#9aa3ad';
  return (
    <View
      style={{
        padding: '20px 12px',
        backgroundColor,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        ...styleToCss(node, theme),
      }}
    >
      {company ? <Text style={{ color, fontSize: '13px' }}>{company}</Text> : null}
      {text ? <Text style={{ color, fontSize: '11px', marginTop: '4px' }}>{text}</Text> : null}
    </View>
  );
}

/** Renderer Registry（原方案 §19）：type → 视图实现；跨端共享语义不共享 DOM */
const RENDERERS: Record<string, (props: NodeProps) => ReactNode> = {
  page: PageView,
  container: ContainerView,
  grid: GridView,
  divider: DividerView,
  text: TextView,
  image: ImageView,
  button: ButtonView,
  'section-title': SectionTitleView,
  video: VideoView,
  spacer: SpacerView,
  'rich-text': RichTextView,
  'tag-group': TagGroupView,
  'bullet-list': BulletListView,
  progress: ProgressView,
  steps: StepsView,
  collapse: CollapseView,
  banner: BannerView,
  'notice-bar': NoticeBarView,
  countdown: CountdownView,
  coupon: CouponView,
  'image-text': ImageTextView,
  footer: FooterView,
  'stat-row': StatRowView,
  'contact-bar': ContactBarView,
  'goods-card': GoodsCardView,
  'goods-list': GoodsListView,
  price: PriceView,
  rating: RatingView,
  'review-card': ReviewCardView,
  'buy-bar': BuyBarView,
  'search-bar': SearchBarView,
  'member-card': MemberCardView,
  'content-card': ContentCardView,
  'content-list': DataListView,
};

export function UnknownNode({ type }: { type: string }): ReactNode {
  const { View, Text } = useKit();
  return (
    <View
      style={{
        margin: '12px',
        padding: '12px',
        borderRadius: '8px',
        backgroundColor: '#f6f7f9',
        border: '1px dashed #d4d8dd',
        textAlign: 'center',
      }}
    >
      <Text style={{ color: '#9aa3ad', fontSize: '12px' }}>组件 {type} 不可用</Text>
    </View>
  );
}

// ============================================================================
// 模板型自定义物料（企业自定义组件，原方案 §64 的 V2 形态）：manifest 带
// x-template 渲染树（现有物料拼装 + ${path} 绑定实例 props），实例化产物是
// 标准节点树 → 三端（画布/H5/weapp）走同一渲染器零差异，不引入企业代码。
// ============================================================================

// ============================================================================
// 运行时物料注册（端上扩展物料）：共享包只给骨架/占位，宿主（user 端）注册
// 真实实现——如 form 物料的表单渲染与提交是端上能力（依赖端 API 与表单 kit），
// 画布无注册时渲染共享骨架预览。回退链：内置表 → 运行时注册 → 模板物料 → 占位。
// ============================================================================

type RuntimeRenderer = (props: NodeProps) => ReactNode;

const RUNTIME_MATERIALS = new Map<string, RuntimeRenderer>();

/** 宿主注册运行时物料实现（type 已存在时覆盖） */
export function registerRuntimeMaterials(materials: Record<string, RuntimeRenderer>): void {
  for (const [type, renderer] of Object.entries(materials)) {
    RUNTIME_MATERIALS.set(type, renderer);
  }
}

export function clearRuntimeMaterials(): void {
  RUNTIME_MATERIALS.clear();
}

/** form 物料共享骨架：标题 + 输入占位 + 提交按钮（真实渲染由宿主注册） */
function FormView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const title = typeof node.props?.title === 'string' ? node.props.title : '';
  return (
    <View
      style={{
        margin: '12px',
        padding: '12px',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        ...styleToCss(node, theme),
      }}
    >
      {title ? <Text style={{ color: '#333333', fontSize: '15px', fontWeight: 'bold' }}>{title}</Text> : null}
      {[0, 1, 2].map((index) => (
        <View key={index} style={{ height: '36px', borderRadius: '6px', backgroundColor: '#f2f3f5' }} />
      ))}
      <View style={{ height: '38px', borderRadius: '8px', backgroundColor: '#e3e8ef', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#9aa3ad', fontSize: '13px' }}>提交（C 端内嵌表单）</Text>
      </View>
    </View>
  );
}

/**
 * product-list 物料共享骨架：按 card.layout 三布局的简化卡片骨架（真实搜索/
 * 分页/数据由宿主注册的运行时承载，画布只看版式）。角标「端上效果为准」提示
 * 编辑者最终渲染以 C 端原生实现为准。
 */
function ProductListView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const props = (node.props ?? {}) as Record<string, unknown>;
  const section = (key: string): Record<string, unknown> => {
    const value = props[key];
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  };
  const card = section('card');
  const search = section('search');
  const pagination = section('pagination');
  const layout = card.layout === 'grid_two' || card.layout === 'large' ? card.layout : 'horizontal';
  const searchEnabled = search.enabled !== false;
  const placeholder = typeof search.placeholder === 'string' && search.placeholder ? search.placeholder : '搜索';
  const showPrice = card.showPrice !== false;
  const showSummary = card.showSummary === true;
  const infinite = pagination.mode === 'infinite';

  const titleLine = (width: string): CSSProperties => ({ height: 12, width, borderRadius: 3, backgroundColor: '#e5e7eb' });
  const priceLine = (marginTop: number): CSSProperties => ({ height: 12, width: 48, borderRadius: 3, backgroundColor: '#fecaca', marginTop });

  const cards: Array<Array<CSSProperties>> =
    layout === 'grid_two'
      ? [
          [titleLine('80%'), ...(showSummary ? [titleLine('55%')] : []), ...(showPrice ? [priceLine(6)] : [])],
          [titleLine('65%'), ...(showSummary ? [titleLine('75%')] : []), ...(showPrice ? [priceLine(6)] : [])],
        ]
      : layout === 'large'
        ? [[titleLine('70%'), ...(showSummary ? [titleLine('90%')] : []), ...(showPrice ? [priceLine(8)] : [])]]
        : [
            [titleLine('90%'), ...(showSummary ? [titleLine('70%')] : []), ...(showPrice ? [priceLine(8)] : [])],
            [titleLine('60%'), ...(showSummary ? [titleLine('85%')] : []), ...(showPrice ? [priceLine(8)] : [])],
          ];

  return (
    <View
      style={{
        position: 'relative',
        margin: '12px',
        padding: '12px',
        borderRadius: '8px',
        backgroundColor: '#f5f6f8',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        ...styleToCss(node, theme),
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          padding: '0 6px',
          backgroundColor: '#e6f4ff',
          borderRadius: '0 8px 0 6px',
          fontSize: 10,
          lineHeight: '16px',
          color: '#1677ff',
        }}
      >
        <Text style={{ color: '#1677ff', fontSize: 10 }}>端上效果为准</Text>
      </View>
      {searchEnabled ? (
        <View style={{ height: 32, borderRadius: '16px', backgroundColor: '#ffffff', display: 'flex', alignItems: 'center', padding: '0 12px' }}>
          <Text style={{ color: '#9aa3ad', fontSize: 12 }}>{placeholder}</Text>
        </View>
      ) : null}
      <View style={{ display: 'flex', flexDirection: 'row', gap: 8 }}>
        {['最新上架', '名称'].map((label, index) => (
          <View key={label} style={{ padding: '2px 10px', borderRadius: 999, backgroundColor: index === 0 ? '#1677ff' : '#ffffff' }}>
            <Text style={{ color: index === 0 ? '#ffffff' : '#666666', fontSize: 11 }}>{label}</Text>
          </View>
        ))}
      </View>
      {layout === 'grid_two' ? (
        <View style={{ display: 'flex', flexDirection: 'row', gap: 8 }}>
          {cards.map((lines, index) => (
            <View key={index} style={{ flex: 1, padding: 8, borderRadius: '8px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <View style={{ height: 96, borderRadius: '6px', backgroundColor: '#e9edf2' }} />
              {lines.map((line, lineIndex) => (
                <View key={lineIndex} style={line} />
              ))}
            </View>
          ))}
        </View>
      ) : layout === 'large' ? (
        cards.map((lines, index) => (
          <View key={index} style={{ borderRadius: '8px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column' }}>
            <View style={{ height: 140, borderRadius: '8px 8px 0 0', backgroundColor: '#e9edf2' }} />
            <View style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {lines.map((line, lineIndex) => (
                <View key={lineIndex} style={line} />
              ))}
            </View>
          </View>
        ))
      ) : (
        cards.map((lines, index) => (
          <View key={index} style={{ padding: 10, borderRadius: '8px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 84, height: 84, borderRadius: '6px', backgroundColor: '#e9edf2' }} />
            <View style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {lines.map((line, lineIndex) => (
                <View key={lineIndex} style={line} />
              ))}
            </View>
          </View>
        ))
      )}
      <View style={{ padding: '6px 0 2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#9aa3ad', fontSize: 11 }}>{infinite ? '上拉加载更多' : '加载更多'}</Text>
      </View>
    </View>
  );
}

/**
 * product-detail 物料共享骨架（保留物家族第二个成员）：图集大图占位 + 价格条 +
 * 标题/摘要灰条 + 图文详读占位（真实数据/三态渲染由宿主注册的运行时承载，画布
 * 只看版式）。角标「端上效果为准」提示编辑者最终渲染以 C 端原生实现为准。
 */
function ProductDetailView({ node, theme }: NodeProps): ReactNode {
  const { View, Text } = useKit();
  const props = (node.props ?? {}) as Record<string, unknown>;
  const section = (key: string): Record<string, unknown> => {
    const value = props[key];
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  };
  const gallery = section('gallery');
  const galleryEnabled = gallery.enabled !== false;
  const showPrice = props.showPrice !== false;
  const showSummary = props.showSummary !== false;
  const showDetail = props.showDetail !== false;

  const grayLine = (height: number, width: string): CSSProperties => ({ height, width, borderRadius: 3, backgroundColor: '#e5e7eb' });

  return (
    <View
      style={{
        position: 'relative',
        margin: '12px',
        borderRadius: '8px',
        backgroundColor: '#f5f6f8',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        ...styleToCss(node, theme),
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          padding: '0 6px',
          backgroundColor: '#e6f4ff',
          borderRadius: '0 0 0 6px',
          fontSize: 10,
          lineHeight: '16px',
          color: '#1677ff',
          zIndex: 1,
        }}
      >
        <Text style={{ color: '#1677ff', fontSize: 10 }}>端上效果为准</Text>
      </View>
      {galleryEnabled ? (
        <View style={{ height: 180, backgroundColor: '#e9edf2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#9aa3ad', fontSize: 12 }}>产品图集</Text>
        </View>
      ) : null}
      <View style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <View style={grayLine(16, '70%')} />
        {showPrice ? <View style={{ height: 16, width: 72, borderRadius: 3, backgroundColor: '#fecaca' }} /> : null}
        {showSummary ? <View style={grayLine(12, '90%')} /> : null}
      </View>
      {showDetail ? (
        <View style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Text style={{ color: '#8a919c', fontSize: 12 }}>图文详读</Text>
          <View style={grayLine(12, '100%')} />
          <View style={grayLine(12, '85%')} />
          <View style={{ height: 90, borderRadius: 6, backgroundColor: '#e9edf2' }} />
          <View style={grayLine(12, '60%')} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * 共享骨架表：宿主未注册运行时实现时的预览兜底。
 * 回退链：内置 RENDERERS → 宿主 RUNTIME_MATERIALS → 模板物料 → 骨架 → UnknownNode。
 * 骨架绝不能进 RENDERERS——否则会短路宿主注册的真实实现。
 */
const SKELETON_MATERIALS = new Map<string, RuntimeRenderer>([
  ['form', FormView],
  ['product-list', ProductListView],
  ['product-detail', ProductDetailView],
]);

const TEMPLATE_MATERIALS = new Map<string, ComponentManifest>();

/** 模板树内是否引用了指定 type（自引用/间接循环在注册期拦截，渲染期不做环检测） */
function templateReferencesType(scaffold: { type: string; children?: Array<unknown> }, type: string): boolean {
  if (scaffold.type === type) return true;
  return (
    Array.isArray(scaffold.children) &&
    scaffold.children.some((child) => {
      const record = child !== null && typeof child === 'object' ? (child as { type?: string; children?: Array<unknown> }) : null;
      return !!record && templateReferencesType(record as { type: string; children?: Array<unknown> }, type);
    })
  );
}

/** 注册企业自定义物料（宿主从服务端拉取后调用；type 已存在时覆盖；自引用循环模板拒绝注册） */
export function registerTemplateMaterials(manifests: ReadonlyArray<ComponentManifest>): void {
  for (const manifest of manifests) {
    const template = manifest['x-template'];
    if (!template) continue;
    if (templateReferencesType(template, manifest.type)) {
      console.error(`[dvml] 自定义物料 ${manifest.type} 的 x-template 引用了自身，已拒绝注册`);
      continue;
    }
    TEMPLATE_MATERIALS.set(manifest.type, manifest);
  }
}

export function clearTemplateMaterials(): void {
  TEMPLATE_MATERIALS.clear();
}

/** 模板实例化：bindValue 把 `${path}` 绑定到实例 props（整串保留原始类型） */
function instantiateTemplate(scaffold: { type: string; props?: Record<string, unknown>; children?: Array<unknown> }, scope: Record<string, unknown>, depth: number): PageNode {
  if (depth > 8) {
    return { id: `tpl-overflow-${depth}`, type: 'text', props: { text: '…' } } as unknown as PageNode;
  }
  const children = Array.isArray(scaffold.children) ? scaffold.children.map((child) => instantiateTemplate(child as typeof scaffold, scope, depth + 1)) : undefined;
  return {
    id: typeof scaffold.props?.id === 'string' ? scaffold.props.id : `tpl-${depth}-${scaffold.type}`,
    type: scaffold.type,
    props: (bindValue(scaffold.props ?? {}, scope) as Record<string, unknown>) ?? {},
    ...(children ? { children } : {}),
  } as unknown as PageNode;
}

function TemplateNodeRenderer({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const manifest = TEMPLATE_MATERIALS.get(node.type);
  const template = manifest?.['x-template'];
  if (!template) {
    return <UnknownNode type={node.type} />;
  }
  const instance = instantiateTemplate(template, (node.props ?? {}) as Record<string, unknown>, 0);
  return <NodeRenderer node={instance} ctx={ctx} theme={theme} actions={actions} />;
}

/** 渲染解析：内置 → 宿主运行时注册 → 模板物料 → 共享骨架 → null（UnknownNode） */
function resolveRenderer(type: string): RuntimeRenderer | null {
  if (RENDERERS[type]) return RENDERERS[type];
  const runtime = RUNTIME_MATERIALS.get(type);
  if (runtime) return runtime;
  if (TEMPLATE_MATERIALS.has(type)) return TemplateNodeRenderer;
  return SKELETON_MATERIALS.get(type) ?? null;
}

/** 编辑态空容器可视落点：空容器零高度既看不见也点不中（用户视角「只加了一条线」） */
const EMPTY_CONTAINER_STYLE: CSSProperties = {
  minHeight: 48,
  padding: 8,
  border: '1.5px dashed #bfbfbf',
  borderRadius: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const EMPTY_CONTAINER_HINT_STYLE: CSSProperties = {
  color: '#999999',
  fontSize: 12,
};

/** 容器类节点左上角常驻名牌（编辑态）：内容撑满后容器仍有一个明确的可点锚点 */
const MATERIAL_NAMES = new Map(BUILTIN_MATERIALS.map((manifest) => [manifest.type, manifest.name]));

const CONTAINER_CHIP_BASE: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  zIndex: 30,
  padding: '0 6px',
  background: '#e6f4ff',
  border: '1px solid #91caff',
  borderRadius: 3,
  fontSize: 11,
  lineHeight: '18px',
  color: '#1677ff',
};

const CONTAINER_CHIP_SELECTED: CSSProperties = {
  background: '#1677ff',
  borderColor: '#1677ff',
  color: '#ffffff',
};

export function NodeRenderer({ node, ctx, theme, actions }: NodeProps): ReactNode {
  const kit = useKit();
  const renderer = resolveRenderer(node.type);
  if (!renderer) {
    return <UnknownNode type={node.type} />;
  }
  const content = renderer({ node, ctx, theme, actions });
  // editor/preview 模式（ctx.onNodePress 注入）才包一层点选桥；runtime 渲染零开销。
  // 桥的 onClick 不冒泡穿透（内层先渲染先命中），保证「点谁选谁」。
  if (!ctx.onNodePress) {
    return <>{content}</>;
  }
  // 声明 children 但为空的节点（容器/宫格）画虚线落点 + 提示；有内容后自动消失
  const emptyContainer = Array.isArray(node.children) && node.children.length === 0;
  // 容器类节点：内容撑满后自身可点面积趋近于零，左上角常驻名牌即「选容器的地方」
  const isParentNode = Array.isArray(node.children);
  return (
    <kit.View
      dataNodeId={node.id}
      dataNodeType={node.type}
      onClick={(event) => {
        // 内层桥先命中后断泡，外层桥不再覆写选中 ——「点谁选谁」
        event?.stopPropagation?.();
        ctx.onNodePress?.(node.id);
      }}
      style={{
        cursor: 'pointer',
        ...(isParentNode ? { position: 'relative' } : {}),
        ...(emptyContainer ? EMPTY_CONTAINER_STYLE : {}),
        ...(ctx.selectedNodeId === node.id ? { outline: '2px solid #1677ff', outlineOffset: 1 } : {}),
      }}
    >
      {isParentNode ? (
        <kit.View
          style={{
            ...CONTAINER_CHIP_BASE,
            ...(ctx.selectedNodeId === node.id ? CONTAINER_CHIP_SELECTED : {}),
          }}
        >
          <kit.Text style={{ fontSize: 11 }}>{MATERIAL_NAMES.get(node.type) ?? node.type}</kit.Text>
        </kit.View>
      ) : null}
      {content}
      {emptyContainer ? <kit.Text style={EMPTY_CONTAINER_HINT_STYLE}>空容器 · 选中后在左侧点选物料放入</kit.Text> : null}
    </kit.View>
  );
}

// ---------- 页面装载（原方案 §63：validate → normalize → render） ----------

export function parseDvmlPage(pageJson: unknown, registry: MaterialRegistry): PageSchema | null {
  const check = validatePage(pageJson, registry);
  if (check.issues.some((issue) => issue.layer === 1)) {
    return null;
  }
  try {
    return normalizePage(pageJson, registry);
  } catch {
    return null;
  }
}

export function DvmlPageRenderer({
  kit,
  actions,
  pageJson,
  enterpriseUuid,
  params,
  resolveDataSource,
  onNodePress,
  selectedNodeId,
}: {
  kit: DvmlComponentKit;
  actions?: DvmlPlatformActions;
  pageJson: unknown;
  enterpriseUuid?: string;
  /** 路由 query 透传（product-detail 实例绑定读 params.product_uuid） */
  params?: Record<string, string>;
  /** 数据获取标准通道（见 @zhenbei/unilibs-dvml-schema/data） */
  resolveDataSource?: DvmlDataSourceResolver;
  onNodePress?: (nodeId: string) => void;
  selectedNodeId?: string | null;
}): ReactNode {
  const registry = useMemo(() => createBuiltinMaterialRegistry(), []);
  const page = useMemo(() => parseDvmlPage(pageJson, registry), [pageJson, registry]);
  if (!page) {
    return (
      <kit.View style={{ padding: '24px', textAlign: 'center' }}>
        <kit.Text style={{ color: '#9aa3ad', fontSize: '13px' }}>页面暂不可用</kit.Text>
      </kit.View>
    );
  }
  return (
    <DvmlKitContext.Provider value={kit}>
      <DvmlActionsContext.Provider value={actions ?? null}>
        <NodeRenderer
          node={page.page.root}
          ctx={{ enterpriseUuid, params, dataSources: page.dataSources, resolveDataSource, onNodePress, selectedNodeId }}
          theme={page.theme}
          actions={actions ?? null}
        />
      </DvmlActionsContext.Provider>
    </DvmlKitContext.Provider>
  );
}
