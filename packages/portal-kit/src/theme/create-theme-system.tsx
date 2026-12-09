import { useEffect, useRef } from 'react';
import Taro from 'virtual:taro/api';
import { View } from 'virtual:taro/components';
import { createPersistStore, useStore } from '../store/create-store';
import { usePageShow } from '../lifecycle/use-page-lifecycle';
import type { Store } from '../store/create-store';
import type { ReactElement, ReactNode } from 'react';

/**
 * 多主题 CSS 变量运行时工厂（Taro H5 + weapp 双目标）。
 *
 * 机制四件套随工厂产出，宿主差异全部经 options 注入（结构/取值分层，同
 * design-tokens defineTokens 先例）：
 * - 主题键白名单 + 缺省键 + 持久化键名/版本/迁移（createPersistStore）；
 * - JS 通道 token 镜像（canvas / 原生 API 取色：tabBar、导航栏、窗口底色）；
 * - CSS 变量整表（weapp 内联串与 page-meta 通道的数据源）。
 *
 * 换肤通道（双端）：
 * - H5：<html data-theme> + .theme-<key> 类，CSS 覆盖块按选择器生效；
 * - weapp：wrapper View 内联整套变量（自定义属性随祖先 style 继承，不依赖
 *   wxss 选择器穿透组件样式隔离）+ page-meta page-style 通道喂页面根。
 */

/** JS 通道的最小公共 token 契约（原生 tabBar/导航栏/窗口底色四件） */
export interface NativeThemeTokens {
  /** 主色（weapp 原生 tabBar 选中色 / canvas 主视觉） */
  primary: string;
  /** 页面底色（weapp 原生 tabBar 底同源） */
  bg: string;
  /** weapp 原生 tabBar 未选中文字色（深浅主题不同） */
  tabColor: string;
  /** 深浅底开关：page-meta 下拉点样式 / 导航栏文字色 / tabBar 边框共用 */
  bgTextStyle: 'dark' | 'light';
}

export interface ThemeSystemOptions<K extends string, T extends NativeThemeTokens> {
  /** 主题键白名单（同时决定 .theme-<key> 类面与脏键兜底范围） */
  keys: ReadonlyArray<K>;
  /** 缺省主题键（脏值/未持久化时的回落） */
  defaultKey: K;
  /** 持久化 storage 键 */
  storageKey: string;
  /** 持久化结构版本（与 storage 记录不一致且提供 migrate 时走迁移） */
  version: number;
  /** 旧结构迁移（返回 null/undefined 保留 initial） */
  migrate?: (legacy: unknown, fromVersion: number) => { key: K } | null | undefined;
  /** JS 通道 token 镜像：每主题一份（T 可在最小契约上扩展宿主字段） */
  tokens: Record<K, T>;
  /** CSS 变量整表：每主题一份（varStyle/pageStyle 的数据源） */
  cssVars: Record<K, Readonly<Record<string, string>>>;
}

export interface CssVarThemeSystem<K extends string, T extends NativeThemeTokens> {
  themeStore: Store<{ key: K }>;
  isThemeKey: (value: unknown) => value is K;
  /** 当前激活主题 key（脏值兜底后），非 React 通道也可用 */
  activeThemeKey: () => K;
  /** canvas / 原生 API 的同步取色口：当前激活主题的 JS 通道 token */
  activeThemeTokens: () => T;
  setTheme: (key: K) => void;
  /** React 订阅口：主题 key 变化触发重渲（主题选择卡、TopBar 等消费） */
  useThemeKey: () => K;
  /** 全局主题壳：整棵页面树挂 .theme-<key> 类 + weapp 内联变量串 */
  ThemeProvider: (props: { children: ReactNode }) => ReactElement;
  /** 页面根主题注入（weapp 端 page-meta 通道，H5 空操作） */
  ThemePageMeta: () => null;
  /** 每主题的变量整串声明（wrapper 内联 style 正本，预计算避免渲染期拼接） */
  varStyle: Record<K, string>;
  /** page-meta page-style 版：变量声明 + page 节点底色（同块声明 var 就地可解析） */
  pageStyle: Record<K, string>;
}

/**
 * page-meta 传参表位次（VPT 0.7.11 构建产物 wxml 实测，勿按源码推断）：
 * p0=background-color 窗口背景 / p1=background-color-bottom / p2=background-color-top
 * / p3=background-text-style 下拉 loading / p4=page-orientation / p5=page-style
 * / p6=root-background-color / p7=root-font-size / p8=scroll-duration / p9=scroll-top。
 * 主题通道只用 p0-p3、p5、p6（主题化窗口与页面根），其余留空走默认。
 */
export const PAGE_STYLE_PROP_INDEX = 5;

export function createCssVarThemeSystem<K extends string, T extends NativeThemeTokens>(options: ThemeSystemOptions<K, T>): CssVarThemeSystem<K, T> {
  const { keys, defaultKey, storageKey, version, migrate, tokens, cssVars } = options;

  function isThemeKey(value: unknown): value is K {
    return typeof value === 'string' && (keys as ReadonlyArray<string>).includes(value);
  }

  const varStyle = Object.fromEntries(
    keys.map((key) => [key, Object.entries(cssVars[key]).map(([name, value]) => `${name}: ${value}`).join('; ')]),
  ) as Record<K, string>;

  const pageStyle = Object.fromEntries(keys.map((key) => [key, `${varStyle[key]}; background-color: var(--portal-bg)`])) as Record<K, string>;

  const themeStore = createPersistStore<{ key: K }>({
    key: storageKey,
    version,
    initial: { key: defaultKey },
    migrate,
  });

  function activeThemeKey(): K {
    const { key } = themeStore.getState();
    return isThemeKey(key) ? key : defaultKey;
  }

  function activeThemeTokens(): T {
    return tokens[activeThemeKey()];
  }

  function setTheme(key: K): void {
    themeStore.setState({ key });
  }

  function useThemeKey(): K {
    return useStore(themeStore, (state) => (isThemeKey(state.key) ? state.key : defaultKey));
  }

  /**
   * 全局主题壳：包住 app 的 children（单页根），给整棵页面树挂 .theme-<key> 类 +
   * 整套语义 token 的内联 style——所有 portal-* 工具类自动跟随换肤，页面零改动。
   * 内联自定义属性是 weapp 动态换肤的标准解法（变量随祖先节点 style 继承，不依赖
   * wxss 选择器能否穿透组件样式隔离/优先级），仅 weapp 注入（React host 元素的
   * style 只认对象，字符串会被忽略）；H5 端变量作用域由 <html data-theme> +
   * .theme-<key> 类承担（宿主 app.css 覆盖块同值）。
   * wrapper 同时扛 h-full（H5 taro_page 有确定高度，页面根的 h-full 链不断；
   * weapp page 高度 auto，类是无害空操作）。
   *
   * 副作用：
   * - H5 同步 <html data-theme>：body 底色与 DOM 树外弹层跟随主题；
   * - weapp 原生 tabBar setTabBarStyle 动态跟色（tabBar 只在 tab 页有效，
   *   非 tab 页/低版本基础库失败静默，保持构建期默认值）；
   * - 窗口背景色随主题（weapp 真机切 tab 时 iOS 重建渲染层，瞬间露出的是
   *   窗口背景色——构建期常量（默认主题浅色），暗色主题下即「白屏一闪」。
   *   page-meta 的 background-color 通道真机实测无效，用官方 API 全局兜底，
   *   随主题换色后各主题闪的都是自己底色（不可见）。仅 weapp（H5 桥是不支持桩）。
   */
  function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useThemeKey();

    useEffect(() => {
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = theme;
      }
      if (typeof Taro.setTabBarStyle === 'function') {
        const current = tokens[theme];
        Taro.setTabBarStyle({
          color: current.tabColor,
          selectedColor: current.primary,
          backgroundColor: current.bg,
          // 深浅底切换 hairline 方向：暗色主题黑边框隐形，换 white
          borderStyle: current.bgTextStyle === 'light' ? 'white' : 'black',
        }).catch(() => {
          // 非 tab 页调用 / 低版本基础库：tab 保持构建期默认色，可接受
        });
      }
      if (process.env.TARO_ENV === 'weapp' && typeof Taro.setBackgroundColor === 'function') {
        Taro.setBackgroundColor({ backgroundColor: tokens[theme].bg }).catch(() => {
          // 低版本基础库：窗口底色保持构建期默认，可接受
        });
      }
    }, [theme]);

    return (
      <View className={`theme-${theme} h-full`} style={process.env.TARO_ENV === 'weapp' ? varStyle[theme] : undefined}>
        {children}
      </View>
    );
  }

  /** wrapper 节点 cl 里的主题类 token（替换用，非全局：cl 内只出现一次） */
  const themeClassRe = new RegExp(`theme-(${keys.join('|')})`);

  /**
   * 页面根主题注入（weapp 端页面根通道）：
   * vite-plugin-taro 在页面配置 enablePageMeta: true 时给每页 wxml 顶部渲染
   * <page-meta ...>，其属性绑定到页面 data 的 pageMeta.*（p0/p1/p2/p6=窗口与根
   * 节点背景、p3=下拉 loading、p5=page-style——位次见 PAGE_STYLE_PROP_INDEX 实测表）。
   * 本组件不渲染任何节点，只在主题变化时把窗口背景 + 整套语义 token 写进当前页的
   * pageMeta data：page 节点（wrapper 之外，回弹区/下拉刷新区）随原生窗口一起
   * 跟随主题。与 H5 的 <html data-theme> 对称：两端的主题作用域都锚在「页面根」。
   *
   * 自愈（缓存页主题面重写）：usePageShow 在缓存页（tab 页常驻栈，onHide 不销毁）
   * 每次显示时重写一次，即使 store 通知在后台页被吞也自愈——社区对「tab 页缓存
   * 不刷新」的标准解法。重写同时覆盖 wrapper 节点（app data 的 app.cn[0]，
   * vpt_fragment 首子节点）：app 层广播按 getCurrentPages() 扇出，weapp 端它只含
   * 当前 tab 的页面栈，其他 tab 的缓存页收不到 wrapper 的 class/内联变量更新，
   * 而旧 wrapper 的变量定义又会遮蔽 page-meta 在 page 根上的新变量，缓存页就停留
   * 在旧主题。store 通知驱动的重渲染对缓存页同样生效（同棵 React 树），故常规路径
   * 在通知时机即已重写，onShow 兜底。
   *
   * 注意：不是 JSX <PageMeta>——VPT 把 page-meta 移出 base.wxml 模板集
   * （transferComponents），vdom 渲染为空，必须走页面 data；pageMeta.sid 供
   * VPT 模板占位（运行时对未知 sid 的事件静默丢弃，值本身无副作用）。
   */
  function ThemePageMeta() {
    const theme = useThemeKey();
    // 挂载时捕获所属页面实例：onShow 回调期间 currentInstance 可能指向别的页面
    const setDataRef = useRef<((data: Record<string, unknown>) => void) | undefined>(undefined);
    const pathRef = useRef<string | undefined>(undefined);

    const apply = () => {
      const page = Taro.getCurrentInstance()?.page as
        | { setData?: (data: Record<string, unknown>) => void; path?: string; data?: { app?: { cn?: Array<{ cl?: string }> } } }
        | undefined;
      const setData = setDataRef.current ?? page?.setData?.bind(page);
      if (!setData || !page) {
        return;
      }
      setDataRef.current = setData;
      pathRef.current = page.path;
      const current = tokens[theme];
      setData({
        pageMeta: {
          sid: pathRef.current ?? 'theme',
          p0: current.bg,
          p1: current.bg,
          p2: current.bg,
          p3: current.bgTextStyle,
          [`p${PAGE_STYLE_PROP_INDEX}`]: pageStyle[theme],
          p6: current.bg,
        },
      });
      // 缓存 tab 页 wrapper 重同步：app.cn[0] 是 vpt_fragment 的首子节点（主题
      // wrapper）。挂载时本 apply 先于 seed 快照执行，app.cn 尚为空数组，校验不过
      // 即跳过（seed 本身就带新主题，无需重写）；缓存页 onShow/通知时机节点已存在，
      // 就地替换主题类 + 整串内联变量。写入失败静默：最坏回退旧行为。
      if (process.env.TARO_ENV === 'weapp') {
        const wrapper = page.data?.app?.cn?.[0];
        if (wrapper && typeof wrapper.cl === 'string' && themeClassRe.test(wrapper.cl)) {
          setData({
            'app.cn.[0].cl': wrapper.cl.replace(themeClassRe, `theme-${theme}`),
            'app.cn.[0].st': varStyle[theme],
          });
        }
      }
      // 原生导航栏跟色（默认导航页；自定义导航页调用失败静默）。浅底主题把
      // 构建期白底校成页面底同源色，暗色主题反白导航文字——等价于把
      // applyNativeTheme 分配到每页 onShow 时机执行。
      if (process.env.TARO_ENV === 'weapp' && typeof Taro.setNavigationBarColor === 'function') {
        Taro.setNavigationBarColor({
          frontColor: current.bgTextStyle === 'light' ? '#ffffff' : '#000000',
          backgroundColor: current.bg,
        }).catch(() => {
          // 自定义导航页 / 低版本基础库：无原生导航栏可染，静默
        });
      }
    };

    useEffect(apply, [theme]);
    // 缓存页自愈：显示时以最新主题重写（H5 的 usePageShow 为空实现，apply 内短路）。
    usePageShow(apply);

    return null;
  }

  return { themeStore, isThemeKey, activeThemeKey, activeThemeTokens, setTheme, useThemeKey, ThemeProvider, ThemePageMeta, varStyle, pageStyle };
}
