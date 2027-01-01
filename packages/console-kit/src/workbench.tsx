import { usePreferences } from '@zhenbei/unilibs-react-runtime';
import { useState, useSyncExternalStore } from 'react';
import { Button, Card, ConfigProvider, Flex, Input, Space, Tag } from 'antd';
import type { ReactNode } from 'react';
import type { NavLayoutRegistry } from './nav';
import { defaultNavRegistry, modernShells, createNavLayoutPreviews } from './nav';
import { BUILTIN_THEME_PACKS, createUnilibsThemeConfig, findThemePack, themePackSettings, useSystemTheme } from './preferences';
import type { ConsolePreferenceStore, ThemePack, ThemeSettings } from './preferences';
import { buildDefaultSections, createSettingsDrawer, PreferenceSection, SettingsChoiceGrid } from './settings-drawer';
import type { CreateSettingsDrawerOptions, SettingsDrawerContext, SettingsDrawerSection, SettingsDrawerItemId } from './settings-drawer';

export interface ConsoleSettingsOptions {
  preferences: ConsolePreferenceStore;
  themePacks?: readonly ThemePack[];
  registry?: NavLayoutRegistry;
}

const { NavLayoutPreview, NavThemePreview } = createNavLayoutPreviews();

function useSettings({ preferences, themePacks = BUILTIN_THEME_PACKS }: ConsoleSettingsOptions): SettingsDrawerContext {
  const settings = useSyncExternalStore(preferences.subscribe, preferences.getThemeSnapshot, preferences.getServerThemeSnapshot);
  const systemDark = useSystemTheme() === 'dark';
  const update = (patch: Partial<ThemeSettings>) => preferences.updateTheme((current) => ({ ...current, ...patch }));
  const packs = themePacks.filter((pack) => preferences.supportsPack(pack.id));
  function selectPack(id: string) {
    const pack = findThemePack(packs, id);
    if (!pack) return;
    update(themePackSettings(pack));
  }
  return {
    themePreferences: settings,
    layoutPreferences: settings,
    displayPreferences: settings,
    updateLayoutPreferences: update,
    updateThemePreferences: update,
    updateDisplayPreferences: update,
    isDarkMode: settings.themeMode === 'system' ? systemDark : settings.themeMode === 'dark',
    themePacks: packs,
    uiStyle: settings.uiStyle,
    applyUiStyle: selectPack,
    resetThemeOverrides: () => selectPack(settings.uiStyle ?? 'classic'),
  };
}

function LayoutPicker({ preferences, registry = defaultNavRegistry }: ConsoleSettingsOptions) {
  const { layout } = usePreferences(preferences);
  const modern = modernShells
    .filter(({ mode }) => preferences.supportsShell(mode))
    .map(({ mode, label }) => ({
      key: mode,
      title: label,
      preview: (
        <svg aria-hidden='true' width='40' viewBox='0 0 40 26' fill='currentColor'>
          <rect width='40' height='26' rx='3' opacity='.1' />
          {mode === 'supabase-studio' ? (
            <>
              <rect width='40' height='5' />
              <rect y='6' width='7' height='20' opacity='.5' />
              <rect x='8' y='6' width='9' height='20' opacity='.3' />
            </>
          ) : mode === 'dual-rail' ? (
            <>
              <rect width='5' height='26' />
              <rect x='6' width='9' height='26' opacity='.35' />
            </>
          ) : (
            <>
              <rect width='40' height='5' />
              <rect y='6' width='40' height='4' opacity='.35' />
            </>
          )}
        </svg>
      ),
    }));
  const classic = preferences.supportsShell('kit') ? registry.list().filter(({ mode }) => preferences.supportsLayout(mode)) : [];
  return (
    <SettingsChoiceGrid
      list={[
        ...modern,
        ...classic.map(({ mode, label, description }) => ({
          key: mode,
          title: label,
          description,
          preview: (
            <span style={{ width: 40 }}>
              <NavLayoutPreview mode={mode} siderTheme={layout.navTheme} />
            </span>
          ),
        })),
      ]}
      value={layout.shellMode === 'kit' ? layout.navLayout : layout.shellMode}
      onChange={(key) => {
        const definition = classic.find(({ mode }) => mode === key);
        if (definition) preferences.setNavigation('kit', definition.mode);
        else preferences.setNavigation(key);
      }}
    />
  );
}

function consoleSections(sections: readonly SettingsDrawerSection[], options: ConsoleSettingsOptions) {
  const items = sections.flatMap((section) => section.items);
  function group(id: string, title: string, ...ids: SettingsDrawerItemId[]): SettingsDrawerSection {
    return { id: `custom:${id}`, title, items: items.filter((item) => ids.includes(item.id)) };
  }
  const layout: SettingsDrawerSection = {
    id: 'layout',
    title: '菜单与导航布局',
    items: [{ id: 'custom:shell', content: <LayoutPicker {...options} /> }],
  };
  return [
    group('appearance', '视觉主题包', 'uiStyle', 'resetThemeOverrides'),
    layout,
    group('mode', '明暗模式', 'themeMode'),
    group('brand', '品牌主色', 'colorPrimary'),
    group('radius', '圆角风格', 'radiusPreset'),
    group('density', '界面密度', 'density', 'compactAlgorithm'),
    group('surface', '表面材质', 'surfaceStyle'),
    group('behavior', '菜单行为与显示', 'navTheme', 'contentWidth', 'scrollMode', 'fixedHeader', 'fixSidebar', 'colorWeak', 'grayMode'),
  ].filter((section) => section.items.length > 0);
}

function drawerOptions(options: ConsoleSettingsOptions): CreateSettingsDrawerOptions {
  return {
    standaloneAppearanceFields: true,
    navLayouts: options.registry ?? defaultNavRegistry,
    useSettings: () => useSettings(options),
    renderLayoutPreview: (mode, siderTheme) => <NavLayoutPreview mode={mode} siderTheme={siderTheme} />,
    renderThemePreview: (variant) => <NavThemePreview variant={variant} />,
    customizeSections: (sections) => consoleSections(sections, options),
  };
}

export function createConsoleSettingsDrawer(options: ConsoleSettingsOptions & { onOpenWorkbench?: () => void }) {
  return createSettingsDrawer({
    ...drawerOptions(options),
    footer: (_, close) => (
      <Flex gap={8}>
        <Button onClick={options.preferences.reset}>重置</Button>
        {options.onOpenWorkbench && (
          <Button
            block
            onClick={() => {
              close();
              options.onOpenWorkbench?.();
            }}
          >
            打开完整主题工作台
          </Button>
        )}
      </Flex>
    ),
  });
}

function PreferenceTransfer({ preferences }: ConsoleSettingsOptions) {
  const snapshot = usePreferences(preferences);
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState(false);
  const json = JSON.stringify(snapshot, null, 2);
  return (
    <Card title='偏好配置'>
      <Input.TextArea
        aria-label='JSON'
        rows={8}
        spellCheck={false}
        value={draft ?? json}
        onChange={(event) => {
          setDraft(event.target.value);
          setError(false);
        }}
      />
      {error && <p role='alert'>配置无效或版本不支持，已保留原有设置。</p>}
      <Flex gap={8} wrap style={{ marginTop: 12 }}>
        <Button
          aria-label='导入'
          onClick={() => {
            const ok = preferences.importJSON(draft ?? json);
            setError(!ok);
            if (ok) setDraft(undefined);
          }}
        >
          导入
        </Button>
        <Button href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)} download='console-preferences.json'>
          导出 JSON
        </Button>
        <Button
          onClick={() => {
            setDraft(undefined);
            setError(false);
            preferences.reset();
          }}
        >
          恢复全部默认设置
        </Button>
      </Flex>
    </Card>
  );
}

export function ThemeWorkbench({ preview, ...options }: ConsoleSettingsOptions & { preview?: ReactNode }) {
  const settings = useSettings(options);
  const sections = consoleSections(buildDefaultSections(settings, drawerOptions(options)), options);
  const appearance = settings.themePreferences;
  const theme = createUnilibsThemeConfig({
    ...appearance,
    isDarkMode: settings.isDarkMode,
    compact: appearance.density === 'compact',
    themePack: findThemePack(settings.themePacks ?? [], settings.uiStyle),
  });
  return (
    <ConfigProvider theme={theme}>
      <Flex className='console-workbench' gap={24} wrap align='start'>
        <Card title='主题与布局' style={{ flex: '2 1 460px', minWidth: 0 }}>
          {sections.map((section, index) => (
            <PreferenceSection key={section.id} {...section} divider={index < sections.length - 1} />
          ))}
        </Card>
        <Flex vertical gap={16} style={{ flex: '1 1 320px', minWidth: 0, position: 'sticky', top: 16 }}>
          <Card title='实时预览'>
            {preview ?? (
              <Space orientation='vertical' size='middle'>
                <Space>
                  <Button type='primary'>保存更改</Button>
                  <Button>取消</Button>
                  <Tag color='success'>已启用</Tag>
                </Space>
                <Input aria-label='预览输入框' placeholder='输入内容查看效果' />
              </Space>
            )}
          </Card>
          <PreferenceTransfer {...options} />
        </Flex>
      </Flex>
    </ConfigProvider>
  );
}
