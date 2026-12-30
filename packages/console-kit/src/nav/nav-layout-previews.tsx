/**
 * 偏好设置预览线框工厂（2026-10-07 自家族 console 上移，取代各家手绘 SVG data-url）
 *
 * @description 预览是五个 shell 取色约定的镜像：顶栏/内容恒当前应用主题 token
 * （NavHeaderBar 约定，不吃 navTheme）；侧栏类导航区按 siderTheme 取亮/暗隔离
 * token 集（宿主 isolatedDarkSidebarTokens 同构：锚定主色与圆角，算法族注入）；
 * 菜单选中态 = colorPrimaryBg 胶囊 + colorPrimary 文本。按 112×72（选项卡片图框
 * 原始比例）一比一矢量绘制，无缩放裁切，亮暗主题自动成立。
 *
 * 宿主差异走工厂注入（CONVENTIONS 上移准入 §2 端口化）：算法族每项目绑定一次，
 * 模式白名单裁剪本项目不提供的布局；营销图仍归宿主，本组件只画 token 线框。
 */

import { Fragment, useMemo } from 'react';
import { theme as antdTheme } from 'antd';
import type { MappingAlgorithm } from 'antd';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import type { ReactElement, ReactNode } from 'react';

/** token 集（useToken().token 与 getDesignToken() 的公共形态） */
type DesignTokens = ReturnType<typeof antdTheme.getDesignToken>;

/** 线框画布（= 设置抽屉选项卡片图框 112×72，一比一绘制避免缩放/裁切） */
const VIEW_W = 112;
const VIEW_H = 72;
/** 顶栏主行高（真实 56px 的缩比口径） */
const TOP_H = 10;

/** 侧栏生效主题（宿主语义：应用暗色恒 'dark'，亮色应用传 navTheme 偏好） */
export type NavPreviewSiderTheme = 'light' | 'dark';

/** 产品算法族注入点：亮/暗二态各派生一次侧栏隔离 token */
export interface NavPreviewAlgorithmInput {
  /**
   * 紧凑算法不参与线框（预览只消费色彩 token，密度派生与 112×72 SVG 无关），
   * kit 恒传 false。端口带上 compact 且用字面量类型钉死，是为了让宿主**直接绑
   * 产品算法工厂**（宿主 create*Algorithms 等签名同构），不必包一层闭包钉字面量。
   */
  compact: false;
  isDarkMode: boolean;
}

export interface CreateNavLayoutPreviewsOptions {
  /**
   * 产品算法族，直接传宿主算法工厂即可（如宿主的 create*Algorithms，签名与端口
   * 同构）；与宿主 isolatedDarkSidebarTokens 的算法同源；缺省 = antd 标准
   * [default|dark]。compact 由 kit 钉 false——线框只消费色彩 token。
   */
  createAlgorithms?: (input: NavPreviewAlgorithmInput) => MappingAlgorithm[];
  /**
   * 本项目要提供的布局模式白名单（缺省全五种，与 builtinNavLayouts 对齐）；
   * 未列入的模式渲染回落 classic 线框（对齐 resolveNavLayout 的兜底纪律）。
   */
  modes?: ReadonlyArray<NavLayoutMode>;
}

export interface NavLayoutPreviewProps {
  mode: NavLayoutMode;
  /** 侧栏生效主题；缺省 'light' */
  siderTheme?: NavPreviewSiderTheme;
}

export interface NavThemePreviewProps {
  /** 变体即所绘：亮/暗两卡各自按对应算法取侧栏配色 */
  variant: NavPreviewSiderTheme;
}

/** 场景调色板：app = 当前应用 token；nav = 侧栏类导航区按亮/暗隔离的 token 集 */
interface ScenePalette {
  app: DesignTokens;
  nav: DesignTokens;
  navDark: boolean;
}

/** 侧栏表面取色：暗 = colorBgElevated，亮 = colorBgContainer（镜像宿主 siderBg 注入） */
function navSurface(p: ScenePalette): string {
  return p.navDark ? p.nav.colorBgElevated : p.nav.colorBgContainer;
}

interface BarProps {
  x: number;
  y: number;
  w: number;
  h?: number;
  rx?: number;
  fill: string;
}

/** 线框最小件：圆角条（文本行/胶囊/图标/指示条共用） */
function Bar({ x, y, w, h = 2, rx = 1, fill }: BarProps) {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} />;
}

/** 顶栏：恒应用 token（colorBgContainer + 下缘 colorBorderSecondary），不吃 navTheme */
function TopBar({ p, x = 0, w = VIEW_W }: { p: ScenePalette; x?: number; w?: number }) {
  return (
    <>
      <rect x={x} y={0} width={w} height={TOP_H} fill={p.app.colorBgContainer} />
      <rect x={x} y={TOP_H} width={w} height={1} fill={p.app.colorBorderSecondary} />
    </>
  );
}

/** 品牌区：主色方块 + 强文本行 */
function Brand({ x, y, accentFill, textFill }: { x: number; y: number; accentFill: string; textFill: string }) {
  return (
    <>
      <Bar x={x} y={y} w={3} h={3} rx={1} fill={accentFill} />
      <Bar x={x + 5} y={y + 0.5} w={11} h={2} fill={textFill} />
    </>
  );
}

/** 顶部模块条：选中模块 = primary 文本行 + 下缘指示条（镜像 NavModuleBar 水平菜单选中态） */
function ModuleItems({ p, xs, w = 9 }: { p: ScenePalette; xs: number[]; w?: number }) {
  return (
    <>
      {xs.map((x, index) => (
        <Fragment key={x}>
          <Bar x={x} y={4} w={w} h={2} fill={index === 0 ? p.app.colorPrimary : p.app.colorTextSecondary} />
          {index === 0 ? <Bar x={x} y={8.5} w={w} h={1.5} rx={0.75} fill={p.app.colorPrimary} /> : null}
        </Fragment>
      ))}
    </>
  );
}

interface SidebarItemProps {
  p: ScenePalette;
  x: number;
  y: number;
  w: number;
  textW?: number;
  selected?: boolean;
}

/** 菜单行：选中 = colorPrimaryBg 胶囊 + primary 文本，未选中 = 次级文本行（悬停/底色留白） */
function SidebarItem({ p, x, y, w, textW = 15, selected = false }: SidebarItemProps) {
  return (
    <>
      {selected ? <rect x={x} y={y} width={w} height={6} rx={2} fill={p.nav.colorPrimaryBg} /> : null}
      <Bar x={x + 4} y={y + 2} w={textW} h={2} fill={selected ? p.nav.colorPrimary : p.nav.colorTextSecondary} />
    </>
  );
}

/** 分组标题行：三级文本的弱化短行 */
function GroupTitle({ p, x, y, w = 8 }: { p: ScenePalette; x: number; y: number; w?: number }) {
  return <Bar x={x} y={y} w={w} h={1.5} rx={0.75} fill={p.nav.colorTextTertiary} />;
}

/** 内容卡片：容器色圆角卡 + 标题行 + 骨架行 */
function ContentCard({ p, x, y, w, h, lines = 2 }: { p: ScenePalette; x: number; y: number; w: number; h: number; lines?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={2} fill={p.app.colorBgContainer} stroke={p.app.colorBorderSecondary} strokeWidth={0.5} />
      <Bar x={x + 4} y={y + 4} w={12} h={2} fill={p.app.colorTextSecondary} />

      {Array.from({ length: lines }, (_, index) => (
        <Bar key={index} x={x + 4} y={y + 9 + index * 4} w={w - 8 - index * 8} h={1.5} rx={0.75} fill={p.app.colorFillQuaternary} />
      ))}
    </>
  );
}

/** 汉堡按钮 + 面包屑 + 头像的顶栏右段内容（侧栏族布局共用） */
function HeaderTrailing({ p, x }: { p: ScenePalette; x: number }) {
  return (
    <>
      <Bar x={x} y={4} w={5} h={2} fill={p.app.colorTextSecondary} />
      <Bar x={x + 9} y={4} w={13} h={2} fill={p.app.colorFillSecondary} />
      <circle cx={106} cy={5} r={2.5} fill={p.app.colorFillSecondary} />
    </>
  );
}

/** 经典侧边栏：常驻分组侧栏（品牌头在侧栏内）+ 顶栏右段 + 内容卡 */
function ClassicScene({ p }: { p: ScenePalette }) {
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <rect x={0} y={0} width={30} height={VIEW_H} fill={navSurface(p)} />
      <rect x={30} y={0} width={0.5} height={VIEW_H} fill={p.nav.colorBorderSecondary} />
      <Brand x={4} y={5} accentFill={p.app.colorPrimary} textFill={p.nav.colorText} />
      <GroupTitle p={p} x={4} y={20} />
      <SidebarItem p={p} x={3} y={26} w={24} selected />
      <SidebarItem p={p} x={3} y={35} w={24} />
      <SidebarItem p={p} x={3} y={44} w={24} />
      <SidebarItem p={p} x={3} y={53} w={24} />
      <SidebarItem p={p} x={3} y={62} w={24} />

      <TopBar p={p} x={30.5} w={VIEW_W - 30.5} />
      <HeaderTrailing p={p} x={34} />

      <ContentCard p={p} x={36} y={16} w={70} h={26} />
      <ContentCard p={p} x={36} y={46} w={70} h={20} lines={1} />
    </>
  );
}

/** 顶部模块+二级侧栏：顶栏品牌+模块条（选中带指示条）+ 当前模块分组树二级栏 */
function MixedScene({ p }: { p: ScenePalette }) {
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <TopBar p={p} />
      <Brand x={3} y={3.5} accentFill={p.app.colorPrimary} textFill={p.app.colorText} />
      <ModuleItems p={p} xs={[21, 34, 47]} />
      <circle cx={106} cy={5} r={2.5} fill={p.app.colorFillSecondary} />

      <rect x={0} y={11} width={22} height={61} fill={navSurface(p)} />
      <rect x={22} y={11} width={0.5} height={61} fill={p.nav.colorBorderSecondary} />
      <GroupTitle p={p} x={4} y={17} />
      <SidebarItem p={p} x={2} y={24} w={18} textW={11} selected />
      <SidebarItem p={p} x={2} y={33} w={18} textW={12} />
      <SidebarItem p={p} x={2} y={42} w={18} textW={10} />
      <SidebarItem p={p} x={2} y={51} w={18} textW={12} />
      <SidebarItem p={p} x={2} y={60} w={18} textW={9} />

      <ContentCard p={p} x={28} y={17} w={78} h={26} />
      <ContentCard p={p} x={28} y={47} w={78} h={19} lines={1} />
    </>
  );
}

/** 纯顶部导航：主行模块条 + 次行横向菜单，无侧栏、内容区横向铺满 */
function TopScene({ p }: { p: ScenePalette }) {
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <TopBar p={p} />
      <Brand x={3} y={3.5} accentFill={p.app.colorPrimary} textFill={p.app.colorText} />
      <ModuleItems p={p} xs={[21, 34, 47]} />
      <circle cx={106} cy={5} r={2.5} fill={p.app.colorFillSecondary} />

      {/* 次行横向菜单（镜像 top shell 主行 56 + 次行 48 双行顶栏） */}
      <rect x={0} y={11} width={VIEW_W} height={7} fill={p.app.colorBgContainer} />
      <rect x={0} y={18} width={VIEW_W} height={1} fill={p.app.colorBorderSecondary} />
      <Bar x={4} y={14} w={10} h={1.5} rx={0.75} fill={p.app.colorPrimary} />
      <Bar x={18} y={14} w={10} h={1.5} rx={0.75} fill={p.app.colorTextSecondary} />
      <Bar x={32} y={14} w={10} h={1.5} rx={0.75} fill={p.app.colorTextSecondary} />
      <Bar x={46} y={14} w={8} h={1.5} rx={0.75} fill={p.app.colorTextSecondary} />

      <ContentCard p={p} x={4} y={24} w={50} h={42} lines={5} />
      <ContentCard p={p} x={58} y={24} w={50} h={42} lines={5} />
    </>
  );
}

/** 双栏图标轨：窄图标轨（品牌块+图标+底部设置）+ 可停靠分组侧栏 + 顶栏右段 */
function RailScene({ p }: { p: ScenePalette }) {
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <rect x={0} y={0} width={12} height={VIEW_H} fill={navSurface(p)} />
      <rect x={12} y={0} width={0.5} height={VIEW_H} fill={p.nav.colorBorderSecondary} />
      <Bar x={3.5} y={4} w={5} h={5} rx={1.5} fill={p.nav.colorText} />
      <Bar x={3.5} y={16} w={5} h={5} rx={1.5} fill={p.nav.colorPrimary} />
      <Bar x={3.5} y={25} w={5} h={5} rx={1.5} fill={p.nav.colorFillSecondary} />
      <Bar x={3.5} y={34} w={5} h={5} rx={1.5} fill={p.nav.colorFillSecondary} />
      <Bar x={3.5} y={63} w={5} h={5} rx={2.5} fill={p.nav.colorFillSecondary} />

      <rect x={12.5} y={0} width={21.5} height={VIEW_H} fill={navSurface(p)} />
      <rect x={34} y={0} width={0.5} height={VIEW_H} fill={p.nav.colorBorderSecondary} />
      <GroupTitle p={p} x={16} y={10} />
      <SidebarItem p={p} x={14} y={17} w={18} textW={10} selected />
      <SidebarItem p={p} x={14} y={26} w={18} textW={11} />
      <SidebarItem p={p} x={14} y={35} w={18} textW={9} />
      <SidebarItem p={p} x={14} y={44} w={18} textW={11} />
      <SidebarItem p={p} x={14} y={53} w={18} textW={8} />

      <TopBar p={p} x={34.5} w={VIEW_W - 34.5} />
      <HeaderTrailing p={p} x={38} />

      <ContentCard p={p} x={40} y={16} w={66} h={26} />
      <ContentCard p={p} x={40} y={46} w={66} h={20} lines={1} />
    </>
  );
}

/** 可隐藏工作区+命令面板：模块分区单侧栏 + 顶栏 ⌘K 胶囊 + 内容区 */
function WorkspaceScene({ p }: { p: ScenePalette }) {
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <rect x={0} y={0} width={30} height={VIEW_H} fill={navSurface(p)} />
      <rect x={30} y={0} width={0.5} height={VIEW_H} fill={p.nav.colorBorderSecondary} />
      <Brand x={4} y={5} accentFill={p.app.colorPrimary} textFill={p.nav.colorText} />

      {/* 模块分区树：分区标题 + 组内叶（镜像 NavSectionedTree 结构） */}
      <GroupTitle p={p} x={4} y={20} w={9} />
      <SidebarItem p={p} x={3} y={26} w={24} selected />
      <SidebarItem p={p} x={3} y={33} w={24} />
      <GroupTitle p={p} x={4} y={43} w={11} />
      <SidebarItem p={p} x={3} y={49} w={24} />
      <SidebarItem p={p} x={3} y={56} w={24} />
      <SidebarItem p={p} x={3} y={63} w={24} />

      <TopBar p={p} x={30.5} w={VIEW_W - 30.5} />
      <Bar x={34} y={4} w={5} h={2} fill={p.app.colorTextSecondary} />
      <Bar x={43} y={4} w={12} h={2} fill={p.app.colorFillSecondary} />

      {/* 命令面板入口胶囊（⌘K） */}
      <rect x={82} y={2.5} width={15} height={5} rx={2.5} fill={p.app.colorBgLayout} stroke={p.app.colorBorderSecondary} strokeWidth={0.5} />
      <Bar x={85.5} y={4.5} w={8} h={1.5} rx={0.75} fill={p.app.colorTextTertiary} />
      <circle cx={103} cy={5} r={2.5} fill={p.app.colorFillSecondary} />

      <ContentCard p={p} x={36} y={16} w={70} h={26} />
      <ContentCard p={p} x={36} y={46} w={70} h={20} lines={1} />
    </>
  );
}

/** 放大的侧栏剖面：同一套菜单解剖在亮/暗两种导航配色下的样子（附顶栏/内容对照） */
function NavThemeScene({ p }: { p: ScenePalette }) {
  const itemYs = [34, 43, 52, 61];

  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill={p.app.colorBgLayout} />

      <TopBar p={p} x={46.5} w={VIEW_W - 46.5} />
      <circle cx={106} cy={5} r={2.5} fill={p.app.colorFillSecondary} />

      <rect x={0} y={0} width={46} height={VIEW_H} fill={navSurface(p)} />
      <rect x={46} y={0} width={0.5} height={VIEW_H} fill={p.nav.colorBorderSecondary} />
      <Bar x={4} y={5} w={6} h={6} rx={1.5} fill={p.app.colorPrimary} />
      <Bar x={13} y={7} w={14} h={2.5} rx={1} fill={p.nav.colorText} />
      <GroupTitle p={p} x={4} y={19} w={12} />

      <rect x={3} y={25} width={40} height={7} rx={2} fill={p.nav.colorPrimaryBg} />
      <Bar x={6} y={27} w={3} h={3} rx={1} fill={p.nav.colorPrimary} />
      <Bar x={12} y={27.5} w={16} h={2} fill={p.nav.colorPrimary} />
      {itemYs.map((y) => (
        <Fragment key={y}>
          <Bar x={6} y={y + 2} w={3} h={3} rx={1} fill={p.nav.colorFillSecondary} />
          <Bar x={12} y={y + 2.5} w={18} h={2} fill={p.nav.colorTextSecondary} />
        </Fragment>
      ))}

      <ContentCard p={p} x={52} y={16} w={54} h={50} lines={6} />
    </>
  );
}

const LAYOUT_SCENES: Record<NavLayoutMode, (props: { p: ScenePalette }) => ReactElement> = {
  classic: ClassicScene,
  mixed: MixedScene,
  top: TopScene,
  rail: RailScene,
  workspace: WorkspaceScene,
};

function PreviewFrame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden='true' className='block h-full w-full'>
      {children}
    </svg>
  );
}

/** 缺省算法族：antd 标准亮/暗（无产品派生） */
const DEFAULT_CREATE_ALGORITHMS = ({ isDarkMode }: NavPreviewAlgorithmInput): MappingAlgorithm[] => [isDarkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm];

/**
 * 预览线框绑定工厂：每宿主调用一次（算法族/模式白名单是产品决策），返回绑定
 * 后的预览组件。侧栏区 token 只锚定主色与圆角（与宿主 isolatedDarkSidebarTokens
 * 同构），线框只消费色彩 token，紧凑算法不参与。
 */
export function createNavLayoutPreviews(options: CreateNavLayoutPreviewsOptions = {}): {
  NavLayoutPreview: (props: NavLayoutPreviewProps) => ReactElement;
  NavThemePreview: (props: NavThemePreviewProps) => ReactElement;
} {
  const createAlgorithms = options.createAlgorithms ?? DEFAULT_CREATE_ALGORITHMS;
  const enabledModes = new Set<NavLayoutMode>(options.modes ?? Object.keys(LAYOUT_SCENES) as NavLayoutMode[]);

  /** 侧栏区隔离 token：锚定当前主色与圆角，算法族按亮/暗二态派生 */
  function useSidebarTokens(dark: boolean): DesignTokens {
    const { token } = antdTheme.useToken();

    return useMemo(
      () =>
        antdTheme.getDesignToken({
          token: {
            colorPrimary: token.colorPrimary,
            borderRadius: token.borderRadius,
          },
          algorithm: createAlgorithms({ compact: false, isDarkMode: dark }),
        }),
      [createAlgorithms, dark, token.borderRadius, token.colorPrimary],
    );
  }

  function NavLayoutPreview({ mode, siderTheme = 'light' }: NavLayoutPreviewProps): ReactElement {
    const { token } = antdTheme.useToken();

    const navDark = siderTheme === 'dark';
    const nav = useSidebarTokens(navDark);
    // 白名单外模式回落 classic 线框（对齐 resolveNavLayout 的兜底纪律，永不缺图）
    const Scene = enabledModes.has(mode) ? LAYOUT_SCENES[mode] : ClassicScene;

    return (
      <PreviewFrame>
        <Scene p={{ app: token, nav, navDark }} />
      </PreviewFrame>
    );
  }

  function NavThemePreview({ variant }: NavThemePreviewProps): ReactElement {
    const { token } = antdTheme.useToken();

    const navDark = variant === 'dark';
    const nav = useSidebarTokens(navDark);

    return (
      <PreviewFrame>
        <NavThemeScene p={{ app: token, nav, navDark }} />
      </PreviewFrame>
    );
  }

  return { NavLayoutPreview, NavThemePreview };
}
