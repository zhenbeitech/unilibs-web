// @vitest-environment jsdom
/** createSettingsDrawer 工厂契约：三段式结构、registry 驱动布局选项、无侧栏禁用、偏好回调透传。 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSettingsDrawer, SettingsChoiceGrid } from './settings-drawer';
import type { CreateSettingsDrawerOptions, SettingsDrawerContext } from './settings-drawer';

import { BUILTIN_THEME_PACKS } from './preferences';
import type { UiStylePreset } from './preferences';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

const LAYOUTS = [
  { mode: 'mixed' as const, label: '混合', description: '顶栏 + 侧栏', supportsCollapse: true },
  { mode: 'top' as const, label: '顶部', description: '纯顶栏' },
];

function makeContext(overrides: Partial<SettingsDrawerContext> = {}): SettingsDrawerContext {
  return {
    themePreferences: { themeMode: 'light', colorPrimary: '#1677ff', compactAlgorithm: false },
    layoutPreferences: {
      navTheme: 'light',
      layout: 'side',
      navLayout: 'mixed',
      contentWidth: 'Fluid',
      scrollMode: 'viewport',
      fixedHeader: true,
      fixSidebar: true,
    },
    displayPreferences: { grayMode: false, colorWeak: false },
    updateThemePreferences: vi.fn(),
    updateLayoutPreferences: vi.fn(),
    updateDisplayPreferences: vi.fn(),
    isDarkMode: false,
    ...overrides,
  };
}

function setup(overrides: Partial<SettingsDrawerContext> = {}, defaultNavLayout?: 'mixed' | 'top', customizeSections?: CreateSettingsDrawerOptions['customizeSections']) {
  const context = makeContext(overrides);
  const SettingsDrawer = createSettingsDrawer({
    useSettings: () => context,
    navLayouts: { list: () => LAYOUTS, get: (mode) => LAYOUTS.find((item) => item.mode === mode) },
    renderLayoutPreview: (mode) => <div data-testid={`preview-${mode}`} />,
    renderThemePreview: (variant) => <div data-testid={`theme-preview-${variant}`} />,
    defaultNavLayout,
    customizeSections,
  });
  render(<SettingsDrawer open onClose={() => {}} />);
  return context;
}

describe('SettingsChoiceGrid', () => {
  it('shows the detailed preview on keyboard focus without changing selection', async () => {
    const onChange = vi.fn();
    render(<SettingsChoiceGrid list={[{ key: 'side', title: '侧栏布局', preview: <span>缩略图</span>, detailPreview: <span>放大布局预览</span> }]} value='side' onChange={onChange} />);
    fireEvent.focus(screen.getByRole('button', { name: '侧栏布局' }));
    await waitFor(() => expect(screen.getByText('放大布局预览')).toBeTruthy());
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('createSettingsDrawer', () => {
  it('三段式结构渲染：风格 / 布局 / 显示（2026-10-12 术语：原「主题」段更名「风格」）', () => {
    setup();
    expect(screen.getByText('风格', { selector: 'h5' })).toBeTruthy();
    expect(screen.getByText('布局', { selector: 'h5' })).toBeTruthy();
    expect(screen.getByText('显示', { selector: 'h5' })).toBeTruthy();
  });

  it('布局模式选项由 registry 驱动，默认模式带标注', () => {
    setup();
    expect(screen.getByText('混合')).toBeTruthy();
    expect(screen.getByText('顶部')).toBeTruthy();

    cleanup();
    setup({}, 'mixed');
    expect(screen.getByText('混合（默认模式）')).toBeTruthy();
  });

  it('预览线框经渲染端口注入（布局跟随 siderTheme、导航主题双卡）', () => {
    setup();
    expect(screen.getByTestId('preview-mixed')).toBeTruthy();
    expect(screen.getByTestId('theme-preview-light')).toBeTruthy();
    expect(screen.getByTestId('theme-preview-dark')).toBeTruthy();
  });

  it('当前布局无侧栏（supportsCollapse 缺省）时固定侧边菜单禁用', () => {
    setup({
      layoutPreferences: {
        navTheme: 'light',
        layout: 'side',
        navLayout: 'top',
        contentWidth: 'Fluid',
        scrollMode: 'viewport',
        fixedHeader: true,
        fixSidebar: false,
      },
    });
    expect(screen.getByText('当前布局无侧边栏。')).toBeTruthy();
  });

  it('偏好写回调透传：主题模式切换与显示开关', () => {
    const context = setup();
    fireEvent.click(screen.getByText('深色'));
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ themeMode: 'dark' });

    fireEvent.click(screen.getAllByRole('switch')[0]);
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ compactAlgorithm: true });
  });

  it('内容宽度在居中和撑满间切换，只更新 contentWidth', () => {
    const context = setup();
    fireEvent.click(screen.getByText('居中'));
    expect(context.updateLayoutPreferences).toHaveBeenCalledWith({ contentWidth: 'Fixed' });

    cleanup();
    const centered = setup({ layoutPreferences: { ...makeContext().layoutPreferences, contentWidth: 'Fixed' } });
    fireEvent.click(screen.getByText('撑满'));
    expect(centered.updateLayoutPreferences).toHaveBeenCalledWith({ contentWidth: 'Fluid' });
  });

  it('滚动模式切换透传 scrollMode 偏好（整页滚动/视口固定）', () => {
    const context = setup();
    expect(screen.getByText('滚动模式', { selector: 'strong' })).toBeTruthy();
    fireEvent.click(screen.getByText('整页滚动'));
    expect(context.updateLayoutPreferences).toHaveBeenCalledWith({ scrollMode: 'page' });

    cleanup();
    const context2 = setup({ layoutPreferences: { ...makeContext().layoutPreferences, scrollMode: 'page' } });
    fireEvent.click(screen.getByText('视口固定'));
    expect(context2.updateLayoutPreferences).toHaveBeenCalledWith({ scrollMode: 'viewport' });
  });

  it('主题色预设点击透传 colorPrimary（宿主色板注入）', () => {
    const context = makeContext({ themePreferences: { themeMode: 'light', colorPrimary: '#1677ff', compactAlgorithm: false } });
    const SettingsDrawer = createSettingsDrawer({
      useSettings: () => context,
      navLayouts: { list: () => LAYOUTS, get: (mode) => LAYOUTS.find((item) => item.mode === mode) },
      renderLayoutPreview: (mode) => <div data-testid={`preview-${mode}`} />,
      renderThemePreview: (variant) => <div data-testid={`theme-preview-${variant}`} />,
      colorPresets: [
        { key: '#1677ff', color: '#1677ff' },
        { key: '#722ed1', color: '#722ed1' },
      ],
    });
    render(<SettingsDrawer open onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '#1677ff' }));
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ colorPrimary: '#1677ff' });
  });

  it('renderExtraSections 扩展段渲染在抽屉最顶部（先于「风格」段），入参为完整偏好上下文', () => {
    let received: SettingsDrawerContext | undefined;
    const context = makeContext();
    const SettingsDrawer = createSettingsDrawer({
      useSettings: () => context,
      navLayouts: { list: () => LAYOUTS, get: (mode) => LAYOUTS.find((item) => item.mode === mode) },
      renderLayoutPreview: (mode) => <div data-testid={`preview-${mode}`} />,
      renderThemePreview: (variant) => <div data-testid={`theme-preview-${variant}`} />,
      renderExtraSections: (ctx) => {
        received = ctx;
        return <section data-testid='extra-section'>视觉风格</section>;
      },
    });
    render(<SettingsDrawer open onClose={() => {}} />);
    expect(screen.getByTestId('extra-section')).toBeTruthy();
    // 上下文透传完整（useSettings() 原对象，含可选 uiStyle 族字段）：宿主段
    // 可读写三类偏好与明暗态，且可选增字段不被丢弃
    expect(received).toStrictEqual(context);
    // 渲染顺序：扩展段位于「风格」段之前（DOM 序）
    const themeHeading = screen.getByText('风格', { selector: 'h5' });
    const extra = screen.getByTestId('extra-section');
    expect(themeHeading.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('上下文带视觉风格字段：「主题」段渲染于「风格」段之前，点「明快」卡透传 applyUiStyle', () => {
    // 预设自 context 注入（展示与行为同源，provider 工厂是唯一注入面）：卡片 =
    // 名称 + seeds 迷你色点 + 选中勾，选中态由 uiStyle 驱动
    const uiStylePresets: ReadonlyArray<UiStylePreset> = [
      { id: 'classic', name: '经典' },
      { id: 'airy', name: '明快', cssScope: 'airy', seeds: { colorPrimary: '#ff3b5c', compactAlgorithm: false } },
    ];
    const applyUiStyle = vi.fn();
    setup({ uiStyle: 'airy', uiStylePresets, applyUiStyle });

    // 「主题」段在「风格」段之前（DOM 序）
    const styleHeading = screen.getByText('风格', { selector: 'h5' });
    const uiStyleHeading = screen.getByText('主题', { selector: 'h5' });
    expect(styleHeading.compareDocumentPosition(uiStyleHeading) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();

    // 卡片：明快卡选中（勾）且携带 seeds 色点；经典卡未选中
    const airyCard = screen.getByRole('button', { name: '明快' });
    expect(airyCard.getAttribute('aria-pressed')).toBe('true');
    expect(airyCard.querySelector('span[style*="rgb(255, 59, 92)"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: '经典' }).getAttribute('aria-pressed')).toBe('false');

    // 点卡调 applyUiStyle（不直写偏好——机制在 provider 的 applyUiStyle）
    fireEvent.click(airyCard);
    expect(applyUiStyle).toHaveBeenCalledTimes(1);
    expect(applyUiStyle).toHaveBeenCalledWith('airy');
  });

  it('上下文不带视觉风格字段：「主题」段整体不渲染（宿主未注入零破坏）', () => {
    setup();
    expect(screen.queryByText('主题', { selector: 'h5' })).toBeNull();
    // 其余三段不受影响
    expect(screen.getByText('风格', { selector: 'h5' })).toBeTruthy();
  });

  it('legacy 模式不渲染三轴视觉定制控件（圆角风格/表面材质/恢复默认）', () => {
    const uiStylePresets: ReadonlyArray<UiStylePreset> = [
      { id: 'classic', name: '经典' },
      { id: 'airy', name: '明快', cssScope: 'airy', seeds: { colorPrimary: '#ff3b5c', compactAlgorithm: false } },
    ];
    setup({ uiStyle: 'classic', uiStylePresets, applyUiStyle: vi.fn() });
    expect(screen.queryByText('圆角风格')).toBeNull();
    expect(screen.queryByText('表面材质')).toBeNull();
    expect(screen.queryByText('恢复默认')).toBeNull();
  });

  it('ThemePack 模式渲染 4 套预览卡、恢复默认与三轴定制控件（圆角/密度/表面材质）', () => {
    const applyUiStyle = vi.fn();
    const resetThemeOverrides = vi.fn();
    const context = setup({
      uiStyle: 'linear',
      themePacks: BUILTIN_THEME_PACKS,
      applyUiStyle,
      resetThemeOverrides,
      themePreferences: {
        themeMode: 'light',
        colorPrimary: '#4f46e5',
        compactAlgorithm: false,
        uiStyle: 'linear',
        density: 'comfortable',
        radiusPreset: 'medium',
        surfaceStyle: 'bordered',
      },
    });

    expect(screen.getByRole('button', { name: /Modern Unilibs Design/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /极简黑白/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /精致微光/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /经典兼容/ })).toBeTruthy();

    fireEvent.click(screen.getByText('恢复默认'));
    expect(resetThemeOverrides).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('圆润'));
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ radiusPreset: 'round' });

    fireEvent.click(screen.getByText('宽松'));
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ density: 'spacious' });

    fireEvent.click(screen.getByText('柔和浮层'));
    expect(context.updateThemePreferences).toHaveBeenCalledWith({ surfaceStyle: 'elevated' });
  });

  it('按稳定 id 隐藏、替换和重排内置项，插入宿主内容并保留偏好回调', () => {
    const context = setup({}, undefined, (sections, settings) => {
      const layout = sections.find((section) => section.id === 'layout')!;
      const width = layout.items.find((item) => item.id === 'contentWidth')!;
      const nav = layout.items.find((item) => item.id === 'navLayout')!;
      return [
        {
          ...layout,
          title: '工作台',
          items: [
            width,
            { id: 'custom:workspace', content: <span>默认工作区</span> },
            { ...nav, content: <button onClick={() => settings.updateLayoutPreferences({ navLayout: 'top' })}>切到顶栏</button> },
          ],
        },
        ...sections.filter((section) => section.id === 'style'),
      ];
    });
    expect(screen.getAllByRole('heading', { level: 5 }).map((el) => el.textContent)).toEqual(['工作台', '风格']);
    expect(screen.queryByText('固定 Header')).toBeNull();
    expect(screen.queryByText('布局模式')).toBeNull();
    const layout = screen.getByText('工作台').closest('section')!;
    expect(layout.textContent).toMatch(/内容宽度.*默认工作区.*切到顶栏/);
    fireEvent.click(screen.getByText('切到顶栏'));
    expect(context.updateLayoutPreferences).toHaveBeenCalledWith({ navLayout: 'top' });
    fireEvent.click(screen.getByText('居中'));
    expect(context.updateLayoutPreferences).toHaveBeenCalledWith({ contentWidth: 'Fixed' });
  });

  it('仅暴露当前模式可见的项，隐藏空段，定制不影响另一个宿主', () => {
    let ids: string[] = [];
    setup({ uiStyle: 'linear', themePacks: BUILTIN_THEME_PACKS, applyUiStyle: vi.fn() }, undefined, (sections) => {
      ids = sections.flatMap((section) => section.items.map((item) => item.id));
      return sections.map((section) => (section.id === 'display' ? { ...section, items: [] } : section));
    });
    expect(ids).toContain('density');
    expect(ids).not.toContain('compactAlgorithm');
    expect(screen.queryByRole('heading', { name: '显示' })).toBeNull();
    cleanup();
    setup();
    expect(screen.getByRole('heading', { name: '显示' })).toBeTruthy();
    expect(screen.getByText('紧凑模式')).toBeTruthy();
  });

  it('配置存在重复标识时指出冲突，避免 React 复用错误的设置项', () => {
    expect(() => setup({}, undefined, (sections) => [...sections, sections[0]!])).toThrow(/Duplicate settings section: style/);
    expect(() =>
      setup({}, undefined, (sections) =>
        sections.map((section) => ({
          ...section,
          items: [...section.items, section.items[0]!],
        })),
      ),
    ).toThrow(/Duplicate settings item: style.themeMode/);
  });

  it('预览项保留名称与选中状态，长说明通过提示查看', () => {
    const context = setup({ uiStyle: 'clerk', themePacks: BUILTIN_THEME_PACKS, applyUiStyle: vi.fn() });
    const pack = screen.getByLabelText('Modern Unilibs Design', { selector: 'button' });
    expect(pack.getAttribute('aria-pressed')).toBe('true');
    expect(pack.textContent).toBe('Modern Unilibs Design');
    expect(screen.getByLabelText('混合', { selector: 'button' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByLabelText('顶部', { selector: 'button' }));
    expect(context.updateLayoutPreferences).toHaveBeenCalledWith({ navLayout: 'top' });
    fireEvent.click(screen.getByLabelText('精致微光', { selector: 'button' }));
    expect(context.applyUiStyle).toHaveBeenCalledWith('stripe');
  });
});
