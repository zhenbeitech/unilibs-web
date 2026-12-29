/**
 * 偏好设置抽屉工厂 —— console「主题 / 风格 / 布局 / 显示」段式设置面板
 *
 * 由项目提供偏好读写、导航布局和预览。按当前主题能力生成默认分组，
 * customizeSections 负责组合分组与条目。顶部扩展和页脚独立于分组。
 *
 * @example
 * ```tsx
 * const SettingsDrawer = createSettingsDrawer({
 *   useSettings: useThemeContext,
 *   navLayouts: navLayoutRegistry,
 *   renderLayoutPreview: (mode, siderTheme) => <NavLayoutPreview mode={mode} siderTheme={siderTheme} />,
 *   renderThemePreview: (variant) => <NavThemePreview variant={variant} />,
 * });
 * ```
 */

import { CheckIcon, ResetIcon } from '@zhenbei/unilibs-icons';
import { Button, ColorPicker, Drawer, Flex, Radio, Segmented, Space, Switch, Typography, theme as antdTheme } from 'antd';
import { MODERN_COLOR_PRESETS, THEME_COLOR_PRESETS } from '@zhenbei/unilibs-runtime-kit';
import type {
  ContentWidth,
  DisplayPreferenceSettings,
  LayoutPreferenceSettings,
  NavTheme,
  ThemePack,
  ThemePreferenceSettings,
  UiDensity,
  UiRadiusPreset,
  UiStyleId,
  UiStylePreset,
  UiSurfaceStyle,
} from '@zhenbei/unilibs-runtime-kit';
import type { LayoutScrollMode } from '@zhenbei/unilibs-web-utils';
import type { NavLayoutMode } from '@zhenbei/unilibs-web-utils';
import { Fragment, type ReactNode } from 'react';

export function ContentWidthSelector({ value, onChange }: { value: ContentWidth; onChange: (value: ContentWidth) => void }) {
  return (
    <Segmented<ContentWidth>
      aria-label='内容宽度'
      block
      value={value}
      onChange={onChange}
      options={[
        { label: '居中', value: 'Fixed' },
        { label: '撑满', value: 'Fluid' },
      ]}
    />
  );
}

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

type BlockCheckboxItem<TKey extends string> = {
  key: TKey;
  title: string;
  description?: string;
  /** 预览线框（主题感知的宿主组件） */
  preview: ReactNode;
};

type BlockCheckboxProps<TKey extends string> = {
  list: ReadonlyArray<BlockCheckboxItem<TKey>>;
  value: TKey;
  onChange: (key: TKey) => void;
};

/** 宿主偏好读写端口（runtime-kit preferences 契约形状） */
export interface SettingsDrawerContext {
  themePreferences: ThemePreferenceSettings;
  layoutPreferences: LayoutPreferenceSettings;
  displayPreferences: DisplayPreferenceSettings;
  updateThemePreferences: (patch: Partial<ThemePreferenceSettings>) => void;
  updateLayoutPreferences: (patch: Partial<LayoutPreferenceSettings>) => void;
  updateDisplayPreferences: (patch: Partial<DisplayPreferenceSettings>) => void;
  isDarkMode: boolean;

  /**
   * 视觉风格轴当前值（2026-10-12 加法式，与 themeMode 正交）。三字段全部**可选**：
   * 宿主上下文（如 ThemeContextValue）未注入时抽屉不渲染「主题」段，存量宿主零破坏。
   */
  uiStyle?: UiStyleId;

  /**
   * 视觉风格预设（provider 工厂选项是唯一注入面，抽屉展示与 applyUiStyle 行为同源）
   */
  uiStylePresets?: ReadonlyArray<UiStylePreset>;

  /**
   * 声明式主题包列表（opt-in）。传入后启用 2×2 可视化主题卡 + 圆角/密度/表面材质三轴定制。
   */
  themePacks?: ReadonlyArray<ThemePack>;

  /**
   * 重置主色/圆角/密度/表面材质为当前主题包默认值
   */
  resetThemeOverrides?: () => void;

  /**
   * 应用视觉风格预设（机制在 provider：写 uiStyle + 种子、回切经存储快照恢复）
   */
  applyUiStyle?: (id: UiStyleId) => void;
}

/** 导航布局定义（registry 项的最小结构面） */
export interface NavLayoutDefinitionLike {
  mode: NavLayoutMode;
  label: string;
  description?: string;
  supportsCollapse?: boolean;
}

/** 导航布局 registry 端口 */
export interface NavLayoutsPort {
  list(): Array<NavLayoutDefinitionLike>;
  get(mode: NavLayoutMode): NavLayoutDefinitionLike | undefined;
}

export type SettingsDrawerItemId =
  | 'uiStyle'
  | 'resetThemeOverrides'
  | 'themeMode'
  | 'colorPrimary'
  | 'radiusPreset'
  | 'density'
  | 'surfaceStyle'
  | 'navLayout'
  | 'compactAlgorithm'
  | 'navTheme'
  | 'scrollMode'
  | 'contentWidth'
  | 'fixedHeader'
  | 'fixSidebar'
  | 'colorWeak'
  | 'grayMode'
  | `custom:${string}`;

export interface SettingsDrawerItem {
  readonly id: SettingsDrawerItemId;
  readonly content: ReactNode;
}

export interface SettingsDrawerSection {
  readonly id: 'theme' | 'style' | 'layout' | 'display' | `custom:${string}`;
  readonly title: string;
  readonly description?: string;
  readonly items: readonly SettingsDrawerItem[];
}

/** 工厂选项 */
export interface CreateSettingsDrawerOptions {
  /**
   * 宿主偏好读写 hook（各仓 theme-context 形状）
   */
  useSettings: () => SettingsDrawerContext;

  /** 按当前能力生成默认分组后调用。返回新的分组与条目顺序，扩展标识以 custom: 开头。 */
  customizeSections?: (sections: readonly SettingsDrawerSection[], settings: SettingsDrawerContext) => readonly SettingsDrawerSection[];

  /**
   * 导航布局 registry（list 驱动布局模式选项、get 驱动侧栏禁用态）
   */
  navLayouts: NavLayoutsPort;

  /**
   * 布局模式预览线框（宿主 NavLayoutPreview 绑定，主题感知）
   */
  renderLayoutPreview: (mode: NavLayoutMode, siderTheme: NavTheme) => ReactNode;

  /**
   * 导航主题预览线框（宿主 NavThemePreview 绑定）
   */
  renderThemePreview: (variant: NavTheme) => ReactNode;

  /**
   * 主题色预设色板，缺省 runtime-kit THEME_COLOR_PRESETS
   */
  colorPresets?: ReadonlyArray<{ key: string; color: string }>;

  /**
   * 产品默认布局模式（该选项标题追加「（默认模式）」标注）
   */
  defaultNavLayout?: NavLayoutMode;

  /**
   * 抽屉标题，默认「偏好设置」
   */
  title?: string;

  /**
   * 宿主自定义扩展段（渲染在抽屉最顶部，先于「主题」段），入参为偏好读写上下文。
   */
  renderExtraSections?: (context: SettingsDrawerContext) => ReactNode;

  /**
   * 抽屉底部扩展区（如「进入完整主题工作台」快捷入口）
   */
  footer?: (context: SettingsDrawerContext) => ReactNode;
}

function item(id: SettingsDrawerItemId, content: ReactNode): SettingsDrawerItem {
  return { id, content };
}

function validateSections(sections: readonly SettingsDrawerSection[]) {
  const sectionIds = new Set<string>();
  for (const section of sections) {
    if (sectionIds.has(section.id)) throw new Error(`Duplicate settings section: ${section.id}`);
    sectionIds.add(section.id);
    const itemIds = new Set<string>();
    for (const entry of section.items) {
      if (itemIds.has(entry.id)) throw new Error(`Duplicate settings item: ${section.id}.${entry.id}`);
      itemIds.add(entry.id);
    }
  }
}

function PreferenceSection({ title, description, items, divider }: SettingsDrawerSection & { divider: boolean }) {
  return (
    <section className='w-full'>
      <Typography.Title level={5} className='!mb-1'>
        {title}
      </Typography.Title>
      {description && (
        <Typography.Paragraph type='secondary' className='!mb-4'>
          {description}
        </Typography.Paragraph>
      )}
      <Space orientation='vertical' size='large' className='w-full'>
        {items.map((entry) => (
          <Fragment key={entry.id}>{entry.content}</Fragment>
        ))}
      </Space>
      {/* 段尾分隔线：居中于两段之间的留白（上下各 32px）。纯 CSS——颜色解析在
          浏览器层（cssVar 模式下 --ant-color-split 恒在组件作用域），主题层按
          风格/明暗调值，JS 不参与；字面量仅为变量缺席时的回退 */}
      {divider && <div aria-hidden className='mt-8 mb-8' style={{ borderBottom: '1px solid var(--ant-color-split, rgba(5, 5, 5, 0.06))' }} />}
    </section>
  );
}

function SettingField({ title, description, control, stacked = false }: { title: string; description?: ReactNode; control: ReactNode; stacked?: boolean }) {
  return (
    <div className='w-full'>
      {stacked ? (
        <Space orientation='vertical' size={12} className='w-full'>
          <div>
            <Typography.Text strong>{title}</Typography.Text>
            {description ? (
              <Typography.Paragraph type='secondary' className='!mb-0 !mt-1 text-xs leading-5'>
                {description}
              </Typography.Paragraph>
            ) : null}
          </div>
          <div>{control}</div>
        </Space>
      ) : (
        <Flex align='center' justify='space-between' gap={16} className='min-h-12'>
          <div className='min-w-0 flex-1 pr-2'>
            <Typography.Text strong>{title}</Typography.Text>
            {description ? (
              <Typography.Paragraph type='secondary' className='!mb-0 !mt-1 text-xs leading-5'>
                {description}
              </Typography.Paragraph>
            ) : null}
          </div>
          <div className='shrink-0'>{control}</div>
        </Flex>
      )}
    </div>
  );
}

function SettingRow({
  title,
  description,
  checked,
  onChange,
  checkedChildren,
  unCheckedChildren,
  disabled = false,
}: {
  title: string;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  checkedChildren?: ReactNode;
  unCheckedChildren?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <SettingField
      title={title}
      description={description}
      control={<Switch checked={checked} onChange={onChange} checkedChildren={checkedChildren} unCheckedChildren={unCheckedChildren} disabled={disabled} />}
    />
  );
}

/**
 * 布局模式选择器组件
 * 使用预览线框让用户直观选择布局模式
 */
function BlockCheckbox<TKey extends string>({ list, value, onChange }: BlockCheckboxProps<TKey>) {
  const { token } = antdTheme.useToken();

  return (
    <div className='flex flex-wrap gap-3'>
      {list.map((item) => {
        const isActive = value === item.key;

        return (
          <button
            key={item.key}
            type='button'
            aria-label={item.title}
            className='relative flex w-[112px] cursor-pointer flex-col overflow-hidden rounded-xl border bg-transparent p-0 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50'
            style={{
              borderColor: isActive ? token.colorPrimary : token.colorBorderSecondary,
              boxShadow: isActive ? token.boxShadowTertiary : 'none',
              background: token.colorBgContainer,
            }}
            onClick={() => onChange(item.key)}
          >
            <div className='relative h-[72px] w-full overflow-hidden border-b' style={{ borderColor: token.colorSplit }}>
              {item.preview}
              {isActive ? (
                <div
                  className='absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-[11px]'
                  style={{
                    background: token.colorPrimary,
                    color: token.colorTextLightSolid,
                  }}
                >
                  <CheckIcon />
                </div>
              ) : null}
            </div>
            <div className='px-3 py-2'>
              <Typography.Text strong className='block text-sm leading-5'>
                {item.title}
              </Typography.Text>
              {item.description ? (
                <Typography.Text type='secondary' className='mt-0.5 block text-xs leading-5'>
                  {item.description}
                </Typography.Text>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}

/**
 * 主题色选择器组件
 * 提供预设颜色和自定义颜色选择
 */
function ThemeColorSelector({ colors, value, onChange }: { colors: ReadonlyArray<{ key: string; color: string }>; value: string; onChange: (color: string) => void }) {
  const { token } = antdTheme.useToken();

  return (
    <div className='flex flex-wrap gap-3'>
      {colors.map((item) => (
        <button
          key={item.key}
          type='button'
          aria-label={item.key}
          className='flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 p-0 transition-transform hover:scale-105'
          style={{
            backgroundColor: item.color,
            boxShadow: value === item.color ? token.boxShadowTertiary : 'none',
          }}
          onClick={() => onChange(item.color)}
        >
          {value === item.color ? <CheckIcon style={{ color: token.colorTextLightSolid, fontSize: 12 }} /> : null}
        </button>
      ))}
    </div>
  );
}

/**
 * 视觉风格卡片组组件（「主题」段选项：名称 + seeds 迷你色点 + 选中勾）
 * 预设与选中态全部来自 context（provider 工厂是唯一注入面，展示与行为同源）；
 * 点卡只调 applyUiStyle——写偏好与回切恢复的机制在 provider，不在抽屉。
 */
function UiStyleCards({ presets, value, onSelect }: { presets: ReadonlyArray<UiStylePreset>; value: UiStyleId; onSelect: (id: UiStyleId) => void }) {
  const { token } = antdTheme.useToken();

  return (
    <div className='flex flex-wrap gap-3'>
      {presets.map((preset) => {
        const isActive = value === preset.id;
        // 迷你色点行 = seeds 声明性数据的展示点（classic 无 seeds = 无点，颜色跟随宿主主题色）
        const seedColors = preset.seeds ? [preset.seeds.colorPrimary] : [];

        return (
          <button
            key={preset.id}
            type='button'
            aria-label={preset.name}
            aria-pressed={isActive}
            className='flex w-[112px] cursor-pointer flex-col gap-2 rounded-xl border bg-transparent px-3 py-2 text-left transition-all hover:-translate-y-0.5'
            style={{
              borderColor: isActive ? token.colorPrimary : token.colorBorderSecondary,
              boxShadow: isActive ? token.boxShadowTertiary : 'none',
              background: token.colorBgContainer,
            }}
            onClick={() => onSelect(preset.id)}
          >
            <span className='flex w-full items-center justify-between gap-1'>
              <Typography.Text strong className='text-sm leading-5'>
                {preset.name}
              </Typography.Text>
              {isActive ? (
                <span
                  className='flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px]'
                  style={{
                    background: token.colorPrimary,
                    color: token.colorTextLightSolid,
                  }}
                >
                  <CheckIcon />
                </span>
              ) : null}
            </span>
            <span className='flex h-3 items-center gap-1'>
              {seedColors.map((color) => (
                <span key={color} className='inline-block h-3 w-3 rounded-full' style={{ backgroundColor: color }} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * 声明式 ThemePack 2×2 可视化预览卡片组（仅 ThemePack 模式渲染）
 */
function ThemePackCards({
  packs,
  value,
  isDarkMode,
  onSelect,
}: {
  packs: ReadonlyArray<ThemePack>;
  value: UiStyleId;
  isDarkMode: boolean;
  onSelect: (id: UiStyleId) => void;
}) {
  const { token } = antdTheme.useToken();

  return (
    <div className='grid grid-cols-2 gap-3'>
      {packs.map((pack) => {
        const isActive = value === pack.id;
        const swatch = isDarkMode ? pack.preview.dark : pack.preview.light;

        return (
          <button
            key={pack.id}
            type='button'
            aria-label={pack.name}
            aria-pressed={isActive}
            className='group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-transparent p-0 text-left transition-all hover:-translate-y-0.5'
            style={{
              borderColor: isActive ? token.colorPrimary : token.colorBorderSecondary,
              boxShadow: isActive ? `0 0 0 1px ${token.colorPrimary}` : 'none',
              background: token.colorBgContainer,
            }}
            onClick={() => onSelect(pack.id)}
          >
            {/* 迷你主题画布缩略图（侧栏 + 顶栏 + 内容卡片 + 主色强调） */}
            <div className='relative flex h-[60px] w-full overflow-hidden p-1.5' style={{ background: swatch.canvas }}>
              <div
                className='mr-1.5 flex h-full w-7 shrink-0 flex-col gap-1 rounded p-1'
                style={{ background: swatch.sidebar, border: `1px solid ${token.colorBorderSecondary}` }}
              >
                <span className='block h-1.5 w-full rounded-sm' style={{ background: swatch.accent }} />
                <span className='block h-1 w-3/4 rounded-sm opacity-30' style={{ background: token.colorText }} />
                <span className='block h-1 w-4/5 rounded-sm opacity-20' style={{ background: token.colorText }} />
              </div>
              <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <div className='h-2.5 w-full rounded-sm' style={{ background: swatch.surface }} />
                <div className='flex flex-1 gap-1'>
                  <div className='flex-1 rounded-sm' style={{ background: swatch.surface }} />
                  <div className='flex-1 rounded-sm' style={{ background: swatch.surface }} />
                </div>
              </div>
              {isActive ? (
                <span
                  className='absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[10px]'
                  style={{ background: token.colorPrimary, color: token.colorTextLightSolid }}
                >
                  <CheckIcon />
                </span>
              ) : null}
            </div>
            <div className='px-2.5 py-2'>
              <div className='flex items-center justify-between gap-1'>
                <Typography.Text strong className='truncate text-xs leading-4'>
                  {pack.name}
                </Typography.Text>
                <span className='inline-block h-2.5 w-2.5 shrink-0 rounded-full' style={{ backgroundColor: swatch.accent }} />
              </div>
              <Typography.Text type='secondary' className='mt-0.5 block truncate text-[11px] leading-4'>
                {pack.description}
              </Typography.Text>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function buildDefaultSections(
  settings: SettingsDrawerContext,
  { navLayouts, renderLayoutPreview, renderThemePreview, colorPresets, defaultNavLayout }: CreateSettingsDrawerOptions,
): SettingsDrawerSection[] {
  const {
    updateThemePreferences,
    updateLayoutPreferences,
    updateDisplayPreferences,
    themePreferences,
    layoutPreferences,
    displayPreferences,
    isDarkMode,
    uiStyle,
    uiStylePresets,
    themePacks,
    resetThemeOverrides,
    applyUiStyle,
  } = settings;

  const isThemePackMode = Boolean(themePacks && themePacks.length > 0);
  const effectiveColorPresets = colorPresets ?? (isThemePackMode ? MODERN_COLOR_PRESETS : THEME_COLOR_PRESETS);

  const siderTheme: NavTheme = isDarkMode ? 'dark' : layoutPreferences.navTheme;
  const navLayoutOptions = navLayouts.list().map((definition) => ({
    key: definition.mode,
    title: definition.mode === defaultNavLayout ? `${definition.label}（默认模式）` : definition.label,
    description: definition.description,
    preview: renderLayoutPreview(definition.mode, siderTheme),
  }));
  const activeNavLayoutDefinition = navLayouts.get(layoutPreferences.navLayout);
  const fixSidebarDisabled = activeNavLayoutDefinition ? !activeNavLayoutDefinition.supportsCollapse : false;

  const activeDensity: UiDensity = themePreferences.density ?? (themePreferences.compactAlgorithm ? 'compact' : 'comfortable');
  const activeRadius: UiRadiusPreset = themePreferences.radiusPreset ?? 'medium';
  const activeSurface: UiSurfaceStyle = themePreferences.surfaceStyle ?? 'bordered';

  const sections: SettingsDrawerSection[] = [];
  if (uiStyle !== undefined && applyUiStyle) {
    if (themePacks?.length) {
      const items = [item('uiStyle', <ThemePackCards packs={themePacks} value={uiStyle} isDarkMode={isDarkMode} onSelect={applyUiStyle} />)];
      if (resetThemeOverrides) {
        items.push(
          item(
            'resetThemeOverrides',
            <div className='flex justify-end'>
              <Button type='link' size='small' icon={<ResetIcon />} onClick={resetThemeOverrides} className='!px-0'>
                恢复默认
              </Button>
            </div>,
          ),
        );
      }
      sections.push({ id: 'theme', title: '主题', description: '选择整体视觉语言包，下方所有微调均可随时一键恢复默认。', items });
    } else if (uiStylePresets) {
      sections.push({
        id: 'theme',
        title: '主题',
        description: '选择整体视觉语言包，与下方明暗、主题色相互独立。',
        items: [item('uiStyle', <UiStyleCards presets={uiStylePresets} value={uiStyle} onSelect={applyUiStyle} />)],
      });
    }
  }

  sections.push({
    id: 'style',
    title: '风格',
    description: '控制主题色与明暗模式。',
    items: [
      item(
        'themeMode',
        <SettingField
          title='主题模式'
          description='切换系统整体明暗外观，可跟随操作系统自动同步。'
          stacked
          control={
            <Radio.Group
              value={themePreferences.themeMode}
              onChange={(e) => updateThemePreferences({ themeMode: e.target.value })}
              optionType='button'
              buttonStyle='solid'
              className='w-full'
            >
              <Radio.Button value='light' className='w-1/3 text-center'>
                浅色
              </Radio.Button>
              <Radio.Button value='system' className='w-1/3 text-center'>
                系统
              </Radio.Button>
              <Radio.Button value='dark' className='w-1/3 text-center'>
                深色
              </Radio.Button>
            </Radio.Group>
          }
        />,
      ),
      item(
        'colorPrimary',
        <SettingField
          title='主题色'
          description='上方选择预设颜色，下方可进一步指定自定义主色。'
          stacked
          control={
            <Space orientation='vertical' size='middle' className='w-full'>
              <div>
                <Typography.Text type='secondary' className='mb-2 block text-xs'>
                  预设颜色
                </Typography.Text>
                <ThemeColorSelector
                  colors={effectiveColorPresets}
                  value={themePreferences.colorPrimary}
                  onChange={(val) => updateThemePreferences({ colorPrimary: val })}
                />
              </div>
              <div>
                <Typography.Text type='secondary' className='mb-2 block text-xs'>
                  自定义颜色
                </Typography.Text>
                <ColorPicker
                  value={themePreferences.colorPrimary}
                  onChangeComplete={(color) => updateThemePreferences({ colorPrimary: color.toHexString() })}
                  showText
                  format='hex'
                />
              </div>
            </Space>
          }
        />,
      ),
      ...(isThemePackMode
        ? [
            item(
              'radiusPreset',
              <SettingField
                title='圆角风格'
                description='调节按钮、输入框与卡片的圆角弧度。'
                stacked
                control={
                  <Segmented
                    block
                    value={activeRadius}
                    onChange={(value) => updateThemePreferences({ radiusPreset: value as UiRadiusPreset })}
                    options={[
                      { label: '锐利', value: 'sharp' },
                      { label: '适中', value: 'medium' },
                      { label: '圆润', value: 'round' },
                    ]}
                  />
                }
              />,
            ),
            item(
              'density',
              <SettingField
                title='界面密度'
                description='控制控件高度、表格行高与卡片留白。'
                stacked
                control={
                  <Segmented
                    block
                    value={activeDensity}
                    onChange={(value) => updateThemePreferences({ density: value as UiDensity })}
                    options={[
                      { label: '紧凑', value: 'compact' },
                      { label: '舒适', value: 'comfortable' },
                      { label: '宽松', value: 'spacious' },
                    ]}
                  />
                }
              />,
            ),
            item(
              'surfaceStyle',
              <SettingField
                title='表面材质'
                description='切换卡片与面板的分层表现形式。'
                stacked
                control={
                  <Segmented
                    block
                    value={activeSurface}
                    onChange={(value) => updateThemePreferences({ surfaceStyle: value as UiSurfaceStyle })}
                    options={[
                      { label: '细描边', value: 'bordered' },
                      { label: '柔和浮层', value: 'elevated' },
                      { label: '极简', value: 'minimal' },
                    ]}
                  />
                }
              />,
            ),
          ]
        : []),
    ],
  });

  sections.push({
    id: 'layout',
    title: '布局',
    description: '控制菜单形态、显示密度与内容区排版。',
    items: [
      item(
        'navLayout',
        <SettingField
          title='布局模式'
          description='选择应用导航结构，切换即时生效且各模式的折叠状态独立记忆。'
          stacked
          control={<BlockCheckbox list={navLayoutOptions} value={layoutPreferences.navLayout} onChange={(mode) => updateLayoutPreferences({ navLayout: mode })} />}
        />,
      ),
      ...(!isThemePackMode
        ? [
            item(
              'compactAlgorithm',
              <SettingRow
                title='紧凑模式'
                description='减少组件间距与留白，适合信息密度更高的后台视图。'
                checked={themePreferences.compactAlgorithm}
                onChange={(checked) => updateThemePreferences({ compactAlgorithm: checked })}
              />,
            ),
          ]
        : []),
      item(
        'navTheme',
        <SettingField
          title='导航主题'
          description='侧栏类导航区域的明暗视觉风格（顶栏恒跟随应用主题）。'
          stacked
          control={
            <BlockCheckbox
              list={[
                {
                  key: 'light',
                  title: '亮色',
                  description: '浅色菜单风格',
                  preview: renderThemePreview('light'),
                },
                {
                  key: 'dark',
                  title: '暗色',
                  description: '深色菜单风格',
                  preview: renderThemePreview('dark'),
                },
              ]}
              value={layoutPreferences.navTheme}
              onChange={(key) => updateLayoutPreferences({ navTheme: key })}
            />
          }
        />,
      ),
      item(
        'scrollMode',
        <SettingField
          title='滚动模式'
          description='整页滚动：页面随内容整体滚动，分页器位于内容末尾；视口固定：高度锁定视口，仅内容区局部滚动，分页器固定在底部。'
          stacked
          control={
            <Segmented
              block
              value={layoutPreferences.scrollMode}
              onChange={(value) => updateLayoutPreferences({ scrollMode: value as LayoutScrollMode })}
              options={[
                { label: '整页滚动', value: 'page' },
                { label: '视口固定', value: 'viewport' },
              ]}
            />
          }
        />,
      ),
      item(
        'contentWidth',
        <SettingField
          title='内容宽度'
          description='居中时限制正文最大宽度，撑满时使用全部可用空间。'
          stacked
          control={<ContentWidthSelector value={layoutPreferences.contentWidth} onChange={(contentWidth) => updateLayoutPreferences({ contentWidth })} />}
        />,
      ),
      item(
        'fixedHeader',
        <SettingRow
          title='固定 Header'
          description='页面滚动时保持顶部导航区域固定可见。'
          checked={layoutPreferences.fixedHeader}
          onChange={(checked) => updateLayoutPreferences({ fixedHeader: checked })}
        />,
      ),
      item(
        'fixSidebar',
        <SettingRow
          title='固定侧边菜单'
          description={fixSidebarDisabled ? '当前布局无侧边栏。' : '页面内容滚动时保持侧边导航区域固定。'}
          checked={layoutPreferences.fixSidebar}
          onChange={(checked) => updateLayoutPreferences({ fixSidebar: checked })}
          disabled={fixSidebarDisabled}
        />,
      ),
    ],
  });

  sections.push({
    id: 'display',
    title: '显示',
    description: '仅处理文档级显示副作用，例如灰度模式与色弱模式。',
    items: [
      item(
        'colorWeak',
        <SettingRow
          title='色弱模式'
          description='针对色彩识别场景提供更友好的对比方式。'
          checked={displayPreferences.colorWeak}
          onChange={(checked) => updateDisplayPreferences({ colorWeak: checked })}
        />,
      ),
      item(
        'grayMode',
        <SettingRow
          title='灰色模式'
          description='将整体界面切换为灰度显示效果。'
          checked={displayPreferences.grayMode}
          onChange={(checked) => updateDisplayPreferences({ grayMode: checked })}
        />,
      ),
    ],
  });

  return sections;
}

export function createSettingsDrawer(options: CreateSettingsDrawerOptions) {
  const { useSettings, title = '偏好设置', renderExtraSections, customizeSections, footer } = options;

  return function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
    const settings = useSettings();
    const sections = buildDefaultSections(settings, options);
    const configured = customizeSections ? customizeSections(sections, settings) : sections;
    if (customizeSections) validateSections(configured);
    const visible = configured.filter((section) => section.items.length > 0);

    return (
      <Drawer
        title={title}
        placement='right'
        onClose={onClose}
        open={open}
        size={settings.themePacks?.length ? 360 : 320}
        styles={{ body: { padding: '20px 24px' } }}
        footer={footer?.(settings)}
      >
        <Space orientation='vertical' size={0} className='w-full'>
          {renderExtraSections?.(settings)}

          {visible.map((section, index) => (
            <PreferenceSection key={section.id} {...section} divider={index < visible.length - 1} />
          ))}
        </Space>
      </Drawer>
    );
  };
}
