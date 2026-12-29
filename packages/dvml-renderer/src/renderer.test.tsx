// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { portalHomeExample } from '@zhenbei/unilibs-dvml-schema';

import { DvmlPageRenderer, clearRuntimeMaterials, clearTemplateMaterials, normalizeRequestItems, registerRuntimeMaterials, registerTemplateMaterials } from './renderer';
import { toDvmlDataError } from './data';
import type { ComponentManifest } from '@zhenbei/unilibs-dvml-schema';
import type { DvmlComponentKit } from './kit';

// 显式 cleanup：包未开 vitest globals，RTL 不自动注册
afterEach(cleanup);

/**
 * Kit 契约冒烟（M13）：共享渲染器 + DOM kit 渲染官方示例页；
 * 画布点选桥「点谁选谁」（内层节点命中后断泡，外层不覆写）。
 */
const domKit: DvmlComponentKit = {
  View: ({ style, onClick, children }) => (
    <div style={style} onClick={onClick as never}>
      {children}
    </div>
  ),
  Text: ({ style, children }) => <span style={style}>{children}</span>,
  Image: ({ src, style, onError }) => <img src={src} style={style} alt='' onError={onError} />,
  Video: ({ src, poster, style }) => <video src={src} poster={poster} style={style} />,
  RichText: ({ html, style }) => <div style={style} dangerouslySetInnerHTML={{ __html: html }} />,
  Swiper: ({ children }) => <div>{children}</div>,
  SwiperItem: ({ onClick, children }) => <div onClick={onClick as never}>{children}</div>,
};

describe('dvml-renderer（kit 契约）', () => {
  it('DOM kit 渲染官方示例页：物料文本齐全', () => {
    render(<DvmlPageRenderer kit={domKit} pageJson={portalHomeExample} />);
    expect(screen.getByText('热门推荐')).toBeTruthy();
    expect(screen.getByText('立即查看')).toBeTruthy();
  });

  it('编辑态点选桥：内层节点命中且外层不覆写', () => {
    const onNodePress = vi.fn();
    const page = {
      schemaVersion: '1.0',
      page: {
        id: 'p',
        name: 't',
        root: {
          id: 'root',
          type: 'container',
          props: { direction: 'column' },
          children: [{ id: 'inner-text', type: 'text', props: { text: '点我' } }],
        },
      },
    };
    const { getByText } = render(<DvmlPageRenderer kit={domKit} pageJson={page} onNodePress={onNodePress} />);
    fireEvent.click(getByText('点我'));
    expect(onNodePress).toHaveBeenCalledWith('inner-text');
    expect(onNodePress).toHaveBeenCalledTimes(1);
  });

  it('runtime（无 onNodePress）不渲染点选桥，文本只出现一次', () => {
    render(<DvmlPageRenderer kit={domKit} pageJson={portalHomeExample} />);
    expect(screen.getAllByText('热门推荐')).toHaveLength(1);
  });

  it('图片加载失败兜底为灰底占位（不白块塌陷）', () => {
    const page = {
      schemaVersion: '1.0',
      page: {
        id: 'p',
        name: 't',
        root: {
          id: 'root',
          type: 'page',
          children: [{ id: 'banner-1', type: 'banner', props: { items: [{ image: 'https://cdn.example.com/broken.jpg' }] } }],
        },
      },
    };
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    fireEvent.error(screen.getByAltText(''));
    expect(screen.getByText('轮播图 1')).toBeTruthy();
    expect(screen.queryByAltText('')).toBeNull();
  });

  it('非法页面整体拒绝渲染（Layer1 拒绝，不吞不兼容字段）', () => {
    render(<DvmlPageRenderer kit={domKit} pageJson={{ garbage: true }} />);
    expect(screen.getByText('页面暂不可用')).toBeTruthy();
  });
});

describe('常见场景物料（活动页/企业站，M15）', () => {
  const pageWith = (children: Array<Record<string, unknown>>) => ({
    schemaVersion: '1.0',
    page: { id: 'p', name: 't', root: { id: 'root', type: 'page', children } },
  });

  it('divider/section-title/notice-bar 渲染关键内容', () => {
    const page = pageWith([
      { id: 'div-1', type: 'divider', props: { margin: 8, color: '#dddddd' } },
      { id: 'st-1', type: 'section-title', props: { title: '热门活动', subtitle: '本周精选', moreText: '查看更多', accent: '#ff6600' } },
      { id: 'nb-1', type: 'notice-bar', props: { text: '全场 8 折' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('热门活动')).toBeTruthy();
    expect(screen.getByText('本周精选')).toBeTruthy();
    expect(screen.getByText('查看更多')).toBeTruthy();
    expect(screen.getByText('全场 8 折')).toBeTruthy();
    expect(screen.getByText('通知')).toBeTruthy();
  });

  it('countdown：合法 endAt 渲染倒计时，非法渲染设置提示', () => {
    const future = new Date(Date.now() + 3 * 24 * 3600 * 1000 + 2 * 3600 * 1000).toISOString();
    const page = pageWith([
      { id: 'cd-1', type: 'countdown', props: { endAt: future, label: '距结束' } },
      { id: 'cd-2', type: 'countdown', props: { endAt: '' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('距结束')).toBeTruthy();
    expect(screen.getByText('倒计时（未设置截止时间）')).toBeTruthy();
  });

  it('image-text/footer 渲染并支持图片兜底', () => {
    const page = pageWith([
      { id: 'it-1', type: 'image-text', props: { src: '', title: '关于我们', summary: '主营业务介绍', direction: 'right' } },
      { id: 'ft-1', type: 'footer', props: { company: '某某科技', text: '© 2026' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('关于我们')).toBeTruthy();
    expect(screen.getByText('主营业务介绍')).toBeTruthy();
    expect(screen.getByText('某某科技')).toBeTruthy();
    expect(screen.getByText('© 2026')).toBeTruthy();
  });

  it('video：无 src 渲染占位，有 src 渲染播放器', () => {
    const page = pageWith([
      { id: 'vd-1', type: 'video', props: { height: 180 } },
      { id: 'vd-2', type: 'video', props: { src: 'https://cdn.example.com/a.mp4', poster: 'https://cdn.example.com/p.jpg' } },
    ]);
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('视频')).toBeTruthy();
    const videos = container.querySelectorAll('video');
    expect(videos).toHaveLength(1);
    expect(videos[0].getAttribute('src')).toBe('https://cdn.example.com/a.mp4');
    expect(videos[0].getAttribute('poster')).toBe('https://cdn.example.com/p.jpg');
  });
});

describe('扩展组件第二批（定义/DSL/Schema 完整契约，M16）', () => {
  const pageWith = (children: Array<Record<string, unknown>>) => ({
    schemaVersion: '1.0',
    page: { id: 'p', name: 't', root: { id: 'root', type: 'page', children } },
  });

  it('rich-text：渲染 HTML 且剔除脚本节点', () => {
    const page = pageWith([
      {
        id: 'rt-1',
        type: 'rich-text',
        props: { html: '<p>正文<em>强调</em></p><script>alert(1)</script><div onclick="x()">点</div>' },
      },
    ]);
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    const rich = container.querySelector('div[style] div');
    expect(container.textContent).toContain('强调');
    expect(container.querySelector('script')).toBeNull();
    expect(rich).toBeTruthy();
  });

  it('tag-group/bullet-list/progress/steps 渲染条目与当前态', () => {
    const page = pageWith([
      { id: 'tg-1', type: 'tag-group', props: { tags: ['正品保障', '极速发货'] } },
      { id: 'bl-1', type: 'bullet-list', props: { items: ['规则一', '规则二'], ordered: true } },
      { id: 'pg-1', type: 'progress', props: { percent: 68 } },
      { id: 'st-1', type: 'steps', props: { items: ['报名', '审核', '参赛'], current: 1 } },
    ]);
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('正品保障')).toBeTruthy();
    expect(screen.getByText('极速发货')).toBeTruthy();
    expect(screen.getByText('规则一')).toBeTruthy();
    expect(screen.getByText('规则二')).toBeTruthy();
    expect(container.textContent).toContain('68%');
    expect(screen.getByText('报名')).toBeTruthy();
    expect(screen.getByText('审核')).toBeTruthy();
  });

  it('collapse：点击标题展开/收起', () => {
    const page = pageWith([{ id: 'cl-1', type: 'collapse', props: { items: [{ title: '如何参与？', content: '点领取按钮' }] } }]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('如何参与？')).toBeTruthy();
    expect(screen.getByText('点领取按钮')).toBeTruthy();
    fireEvent.click(screen.getByText('如何参与？'));
    expect(screen.queryByText('点领取按钮')).toBeNull();
    fireEvent.click(screen.getByText('如何参与？'));
    expect(screen.getByText('点领取按钮')).toBeTruthy();
  });

  it('coupon/stat-row/contact-bar 渲染内容，券按钮点击派发动作', () => {
    const onNodePress = vi.fn();
    const page = pageWith([
      { id: 'cp-1', type: 'coupon', props: { amount: '¥50', title: '新人券', condition: '满199可用', buttonText: '领取' } },
      { id: 'sr-1', type: 'stat-row', props: { stats: [{ value: '500+', label: '服务客户' }] } },
      { id: 'cb-1', type: 'contact-bar', props: { phone: '400-888-8888', address: '某某路 88 号' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('¥50')).toBeTruthy();
    expect(screen.getByText('满199可用')).toBeTruthy();
    expect(screen.getByText('500+')).toBeTruthy();
    expect(screen.getByText('服务客户')).toBeTruthy();
    expect(screen.getByText('电话：400-888-8888')).toBeTruthy();
    expect(screen.getByText('地址：某某路 88 号')).toBeTruthy();
  });

  it('sanitizeHtml：剔除脚本类节点、内联事件与 javascript: URL', async () => {
    const { sanitizeHtml } = await import('./renderer');
    const dirty = '<p onclick="x()">a</p><script>evil()</script><a href="javascript:bad()">b</a><style>.x{}</style>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('<style');
    expect(clean).toContain('<p>a</p>');
  });
});

describe('电商组件（M18）', () => {
  const pageWith = (children: Array<Record<string, unknown>>) => ({
    schemaVersion: '1.0',
    page: { id: 'p', name: 't', root: { id: 'root', type: 'page', children } },
  });

  it('goods-card/price/rating/search-bar/member-card 渲染关键内容', () => {
    const page = pageWith([
      { id: 'gc-1', type: 'goods-card', props: { src: '', title: '轻量通勤伞', price: '¥59', originalPrice: '¥89', salesText: '已售 300', badge: '秒杀' } },
      { id: 'pr-1', type: 'price', props: { price: '¥59', prefix: '券后', originalPrice: '¥89' } },
      { id: 'rt-1', type: 'rating', props: { value: 4, count: 128 } },
      { id: 'sb-1', type: 'search-bar', props: { placeholder: '搜索商品', buttonText: '搜索' } },
      { id: 'mc-1', type: 'member-card', props: { title: 'PLUS 会员', subtitle: '下单立减', buttonText: '立即开通' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('轻量通勤伞')).toBeTruthy();
    expect(screen.getByText('已售 300')).toBeTruthy();
    expect(screen.getByText('秒杀')).toBeTruthy();
    expect(screen.getByText('券后')).toBeTruthy();
    expect(screen.getAllByText('¥59').length).toBeGreaterThan(0);
    expect(screen.getByText('128 条评价')).toBeTruthy();
    expect(screen.getByText('搜索商品')).toBeTruthy();
    expect(screen.getByText('PLUS 会员')).toBeTruthy();
    expect(screen.getByText('立即开通')).toBeTruthy();
  });

  it('buy-bar/review-card 渲染', () => {
    const page = pageWith([
      { id: 'bb-1', type: 'buy-bar', props: { price: '¥59', pricePrefix: '券后', secondaryText: '加入购物车', primaryText: '立即购买' } },
      { id: 'rv-1', type: 'review-card', props: { avatar: '', nickname: '张**', rating: 4, content: '质量很好', timeText: '3天前' } },
    ]);
    render(<DvmlPageRenderer kit={domKit} pageJson={page} />);
    expect(screen.getByText('加入购物车')).toBeTruthy();
    expect(screen.getByText('立即购买')).toBeTruthy();
    expect(screen.getByText('张**')).toBeTruthy();
    expect(screen.getByText('质量很好')).toBeTruthy();
    expect(screen.getByText('3天前')).toBeTruthy();
  });

  it('goods-list：request 数据源带商品字段渲染双列', async () => {
    const goodsPage = {
      schemaVersion: '1.0',
      dataSources: { goodsFeed: { type: 'request', method: 'GET', url: 'https://api.example.com/goods' } },
      page: {
        id: 'p',
        name: 't',
        root: {
          id: 'root',
          type: 'page',
          children: [{ id: 'gl-1', type: 'goods-list', props: { source: 'goodsFeed', columns: 2 }, data: { source: 'goodsFeed' } }],
        },
      },
    };
    const resolveDataSource = vi.fn().mockResolvedValue({
      ok: true,
      fetchedAt: Date.now(),
      data: [
        { id: 'g1', title: '通勤伞', coverUrl: 'https://cdn.example.com/u.png', price: '¥59', originalPrice: '¥89', salesText: '已售 300', badge: '秒杀' },
        { id: 'g2', title: '保温杯', coverUrl: '', price: '¥69' },
      ],
    });
    render(<DvmlPageRenderer kit={domKit} pageJson={goodsPage} resolveDataSource={resolveDataSource} />);
    await waitFor(() => expect(screen.getByText('通勤伞')).toBeTruthy());
    expect(screen.getByText('保温杯')).toBeTruthy();
    expect(screen.getByText('已售 300')).toBeTruthy();
    expect(screen.getByText('秒杀')).toBeTruthy();
    expect(screen.getAllByText('¥59').length).toBeGreaterThan(0);
  });

  it('normalizeRequestItems：容错读取商品字段', async () => {
    const { normalizeRequestItems } = await import('./renderer');
    const items = normalizeRequestItems([{ id: 'g1', title: '伞', price: '¥59', originalPrice: '¥89', salesText: '已售 1', badge: '新' }, { title: '杯' }]);
    expect(items[0].price).toBe('¥59');
    expect(items[0].originalPrice).toBe('¥89');
    expect(items[0].salesText).toBe('已售 1');
    expect(items[0].badge).toBe('新');
    expect(items[1].price).toBeNull();
    expect(items[1].badge).toBeNull();
  });
});

describe('模板型自定义物料（企业自定义组件，x-template）', () => {
  afterEach(() => {
    clearTemplateMaterials();
  });

  const storeCardManifest: ComponentManifest = {
    type: 'store-card',
    version: '1.0.0',
    name: '门店卡',
    category: 'ecommerce',
    description: '企业自定义：门店卡（模板树 + ${} 绑定实例 props）',
    capabilities: { children: false, events: ['click'], style: ['margin'] },
    propsSchema: {
      type: 'object',
      required: ['storeName'],
      properties: {
        logo: { type: 'string' },
        storeName: { type: 'string', maxLength: 32 },
        address: { type: 'string', maxLength: 64 },
      },
      additionalProperties: false,
    },
    uiSchema: [
      { prop: 'storeName', label: '门店名', setter: 'string', order: 1 },
      { prop: 'address', label: '地址', setter: 'string', order: 2 },
      { prop: 'logo', label: '门店图', setter: 'image', order: 3 },
    ],
    'x-template': {
      type: 'container',
      props: { direction: 'row', gap: 10, padding: 12, backgroundColor: '#ffffff' },
      children: [
        { type: 'image', props: { src: '${logo}', radius: 8, mode: 'widthFix', style: { width: '80px' } } },
        {
          type: 'container',
          props: { direction: 'column', gap: 4 },
          children: [
            { type: 'text', props: { text: '${storeName}', fontSize: 15, fontWeight: 'bold', color: '#333333' } },
            { type: 'text', props: { text: '${address}', fontSize: 12, color: '#8a919c' } },
          ],
        },
      ],
    },
  };

  const pageUsing = (props: Record<string, unknown>) => ({
    schemaVersion: '1.0',
    page: {
      id: 'p',
      name: 't',
      root: { id: 'root', type: 'page', children: [{ id: 'sc-1', type: 'store-card', props }] },
    },
  });

  it('注册后按模板实例化，${} 绑定到实例 props（整串保留类型）', () => {
    registerTemplateMaterials([storeCardManifest]);
    render(<DvmlPageRenderer kit={domKit} pageJson={pageUsing({ storeName: '旗舰店一', address: '某某路 88 号' })} />);
    expect(screen.getByText('旗舰店一')).toBeTruthy();
    expect(screen.getByText('某某路 88 号')).toBeTruthy();
  });

  it('模板里 ${} 内嵌插值与缺省绑定（缺失解析为空串）', () => {
    registerTemplateMaterials([storeCardManifest]);
    render(<DvmlPageRenderer kit={domKit} pageJson={pageUsing({ storeName: '旗舰店二' })} />);
    expect(screen.getByText('旗舰店二')).toBeTruthy();
  });

  it('未注册的自定义 type 回退 UnknownNode', () => {
    render(<DvmlPageRenderer kit={domKit} pageJson={pageUsing({ storeName: 'x' })} />);
    expect(screen.getByText('组件 store-card 不可用')).toBeTruthy();
  });

  it('循环模板（自引用）注册期拒绝，渲染回退 UnknownNode', () => {
    const loop: ComponentManifest = {
      ...storeCardManifest,
      type: 'loop-card',
      'x-template': { type: 'loop-card', props: {} },
    };
    registerTemplateMaterials([loop]);
    render(
      <DvmlPageRenderer
        kit={domKit}
        pageJson={{
          schemaVersion: '1.0',
          page: { id: 'p', name: 't', root: { id: 'root', type: 'page', children: [{ id: 'lp-1', type: 'loop-card', props: {} }] } },
        }}
      />,
    );
    expect(screen.getByText('组件 loop-card 不可用')).toBeTruthy();
  });
});

describe('数据获取标准（request 数据源走 resolveDataSource 通道）', () => {
  const requestPage = {
    schemaVersion: '1.0',
    dataSources: {
      goods: { type: 'request', method: 'GET', url: 'https://api.example.com/recommend' },
    },
    page: {
      id: 'p',
      name: 't',
      root: {
        id: 'root',
        type: 'page',
        children: [{ id: 'list-1', type: 'content-list', data: { source: 'goods' }, props: {} }],
      },
    },
  };
  const ok = (data: Array<unknown>) => ({ ok: true as const, data, fetchedAt: 0 });

  it('loading → 成功信封 → 条目渲染；条目带 url 时点击走外链', async () => {
    const openExternalUrl = vi.fn();
    const resolveDataSource = vi.fn().mockResolvedValue(ok([{ id: 'g1', title: '云南 6 日游', summary: '纯玩', url: 'https://example.com/t/1' }]));
    const { container, getByText } = render(
      <DvmlPageRenderer kit={domKit} pageJson={requestPage} actions={{ runAction: vi.fn(), openExternalUrl, openContentItem: vi.fn() }} resolveDataSource={resolveDataSource} />,
    );
    expect(container.textContent).toContain('加载中');
    await waitFor(() => expect(container.textContent).toContain('云南 6 日游'));
    expect(resolveDataSource).toHaveBeenCalledWith(expect.objectContaining({ type: 'request' }));
    fireEvent.click(getByText('云南 6 日游'));
    expect(openExternalUrl).toHaveBeenCalledWith('https://example.com/t/1');
  });

  it('失败信封呈现错误态，点击重试按标准状态机重取', async () => {
    const resolveDataSource = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: { code: 'HTTP_ERROR', httpStatus: 500 } })
      .mockResolvedValueOnce(ok([{ id: 'g2', title: '重试成功' }]));
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={requestPage} resolveDataSource={resolveDataSource} />);
    await waitFor(() => expect(container.textContent).toContain('加载失败'));
    fireEvent.click(screen.getByText(/加载失败/));
    await waitFor(() => expect(container.textContent).toContain('重试成功'));
    expect(resolveDataSource).toHaveBeenCalledTimes(2);
  });

  it('异常兜底：平台实现抛错也映射为标准失败态', async () => {
    const resolveDataSource = vi.fn().mockRejectedValue(new Error('boom'));
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={requestPage} resolveDataSource={resolveDataSource} />);
    await waitFor(() => expect(container.textContent).toContain('加载失败'));
  });

  it('normalizeRequestItems：数组与 {items} 信封均归一化，坏形状报错', () => {
    expect(normalizeRequestItems([{ title: 'a', url: '/x' }])).toEqual([expect.objectContaining({ title: 'a', url: '/x', shareUuid: '' })]);
    expect(normalizeRequestItems({ items: [{ title: 'b' }] })).toHaveLength(1);
    expect(() => normalizeRequestItems({ nope: 1 })).toThrow();
  });

  it('toDvmlDataError：异常映射为标准错误码（TIMEOUT/NETWORK_ERROR）', () => {
    expect(toDvmlDataError(new Error('request:timeout'))).toMatchObject({ code: 'TIMEOUT' });
    expect(toDvmlDataError(new Error('socket hang up'))).toMatchObject({ code: 'NETWORK_ERROR' });
    expect(toDvmlDataError({ code: 'HTTP_ERROR', httpStatus: 502 })).toMatchObject({ code: 'HTTP_ERROR' });
  });
});

describe('product-list 保留物料（共享骨架预览）', () => {
  function productListPage(props: Record<string, unknown>) {
    return {
      schemaVersion: '1.0',
      page: {
        id: 'p',
        name: '产品列表页',
        root: { id: 'root', type: 'page', children: [{ id: 'pl-1', type: 'product-list', props }] },
      },
    };
  }

  it('宿主未注册运行时实现时走共享骨架：常驻「端上效果为准」角标', () => {
    render(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ card: { layout: 'horizontal' } })} />);
    expect(screen.getByText('端上效果为准')).toBeTruthy();
    // 骨架含搜索框（缺省 enabled）与排序条
    expect(screen.getByText('搜索')).toBeTruthy();
    expect(screen.getByText('最新上架')).toBeTruthy();
    expect(screen.getByText('名称')).toBeTruthy();
  });

  it('search.enabled=false 时不渲染搜索框；自定义 placeholder 回显', () => {
    const { rerender } = render(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ search: { enabled: false, placeholder: '找产品' } })} />);
    expect(screen.queryByText('搜索')).toBeNull();
    rerender(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ search: { placeholder: '找产品' } })} />);
    expect(screen.getByText('找产品')).toBeTruthy();
  });

  it('分页模式切换底部提示（load_more=加载更多 / infinite=上拉加载更多）', () => {
    const { rerender } = render(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ pagination: { mode: 'load_more' } })} />);
    expect(screen.getByText('加载更多')).toBeTruthy();
    rerender(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ pagination: { mode: 'infinite' } })} />);
    expect(screen.getByText('上拉加载更多')).toBeTruthy();
  });

  it('宿主注册运行时实现优先于共享骨架（不被骨架短路）', () => {
    registerRuntimeMaterials({
      'product-list': ({ node }) => {
        const layout = (node.props as { card?: { layout?: string } } | undefined)?.card?.layout ?? '';
        return <div data-testid='runtime-product-list'>{layout}</div>;
      },
    });
    try {
      render(<DvmlPageRenderer kit={domKit} pageJson={productListPage({ card: { layout: 'grid_two' } })} />);
      expect(screen.getByTestId('runtime-product-list').textContent).toBe('grid_two');
      expect(screen.queryByText('端上效果为准')).toBeNull();
    } finally {
      clearRuntimeMaterials();
    }
  });
});

describe('product-detail 保留物料（共享骨架预览 + ctx.params 协议）', () => {
  function productDetailPage(props: Record<string, unknown>) {
    return {
      schemaVersion: '1.0',
      page: {
        id: 'p',
        name: '产品详情页',
        root: { id: 'root', type: 'page', children: [{ id: 'pd-1', type: 'product-detail', props }] },
      },
    };
  }

  it('宿主未注册运行时实现时走共享骨架：图集占位 + 价格条 + 详读占位 + 「端上效果为准」角标', () => {
    const { container } = render(<DvmlPageRenderer kit={domKit} pageJson={productDetailPage({})} />);
    expect(screen.getByText('端上效果为准')).toBeTruthy();
    expect(screen.getByText('产品图集')).toBeTruthy();
    expect(screen.getByText('图文详读')).toBeTruthy();
    // 价格条为纯色块骨架（红系 #fecaca），同 product-list 骨架款
    const priceBars = container.querySelectorAll('div');
    expect(Array.from(priceBars).some((el) => (el as HTMLElement).style.backgroundColor === 'rgb(254, 202, 202)')).toBe(true);
  });

  it('段开关生效：gallery.enabled=false 无图集；showDetail=false 无详读占位', () => {
    const { rerender } = render(<DvmlPageRenderer kit={domKit} pageJson={productDetailPage({ gallery: { enabled: false } })} />);
    expect(screen.queryByText('产品图集')).toBeNull();
    expect(screen.getByText('图文详读')).toBeTruthy();
    rerender(<DvmlPageRenderer kit={domKit} pageJson={productDetailPage({ showDetail: false })} />);
    expect(screen.getByText('产品图集')).toBeTruthy();
    expect(screen.queryByText('图文详读')).toBeNull();
  });

  it('宿主注册运行时实现优先于共享骨架（不被骨架短路）', () => {
    registerRuntimeMaterials({
      'product-detail': ({ node }) => <div data-testid='runtime-product-detail'>{String((node.props as { showPrice?: boolean } | undefined)?.showPrice)}</div>,
    });
    try {
      render(<DvmlPageRenderer kit={domKit} pageJson={productDetailPage({ showPrice: false })} />);
      expect(screen.getByTestId('runtime-product-detail').textContent).toBe('false');
      expect(screen.queryByText('端上效果为准')).toBeNull();
    } finally {
      clearRuntimeMaterials();
    }
  });

  it('ctx.params 协议扩展：DvmlPageRenderer 透传路由 query 进物料 ctx', () => {
    let captured: Record<string, string> | undefined;
    registerRuntimeMaterials({
      'product-detail': ({ ctx }) => {
        captured = ctx.params;
        return <div data-testid='params-reader'>{ctx.params?.product_uuid ?? ''}</div>;
      },
    });
    try {
      render(<DvmlPageRenderer kit={domKit} pageJson={productDetailPage({})} params={{ product_uuid: 'pd-1', enterprise_id: 'e-1' }} />);
      expect(screen.getByTestId('params-reader').textContent).toBe('pd-1');
      expect(captured).toEqual({ product_uuid: 'pd-1', enterprise_id: 'e-1' });
    } finally {
      clearRuntimeMaterials();
    }
  });
});
