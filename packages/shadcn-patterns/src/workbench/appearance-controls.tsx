import { CheckIcon, ResetIcon } from '@zhenbei/unilibs-icons';
import { Button, ColorSwatchPicker, SegmentedControl, cn } from '@zhenbei/unilibs-shadcn-ui';
import type { UiDensity, UiRadiusPreset, UiSurfaceStyle, ThemeMode } from '@zhenbei/unilibs-web-utils';
import { modernShells } from '../nav/console-shell';
import type { ShadcnNavLayoutMode, ShadcnThemeContextValue, ShadcnThemePack } from '../themes';

export const SHADCN_COLOR_PRESETS = [
  '#3ecf8e',
  '#18181b',
  '#6c47ff',
  '#635bff',
  '#2563eb',
  '#0d9488',
  '#d97706',
  '#e11d48',
] as const;

const SHELL_DESCRIPTIONS: Record<ShadcnNavLayoutMode, string> = {
  'supabase-studio': '全宽顶栏 + 可展开主导航 + 分组二级栏',
  'classic-sidebar': '经典分组单侧栏，全菜单一屏直达',
  'dual-rail': '紧凑图标轨 + 独立二级上下文栏',
  'studio-top': '单行顶栏导航，省去双行高度，最大化画布空间',
};

function LayoutThumbnail({ mode }: { mode: ShadcnNavLayoutMode }) {
  return (
    <svg aria-hidden='true' width='44' height='28' viewBox='0 0 44 28' fill='currentColor' className='shrink-0 rounded border border-border/70 bg-background/60 p-0.5 text-foreground'>
      <rect width='44' height='28' rx='2' opacity='0.06' />
      {mode === 'supabase-studio' ? (
        <>
          <rect width='44' height='5' rx='1' opacity='0.8' />
          <rect y='6' width='7' height='22' rx='1' opacity='0.45' />
          <rect x='8' y='6' width='11' height='22' rx='1' opacity='0.22' />
        </>
      ) : mode === 'classic-sidebar' ? (
        <>
          <rect width='11' height='28' rx='1' opacity='0.55' />
          <rect x='2' y='8' width='7' height='1.5' rx='0.75' opacity='0.35' />
          <rect x='2' y='16' width='7' height='1.5' rx='0.75' opacity='0.35' />
          <rect x='12' width='32' height='5' rx='1' opacity='0.8' />
        </>
      ) : mode === 'dual-rail' ? (
        <>
          <rect width='6' height='28' rx='1' opacity='0.8' />
          <rect x='7' width='11' height='28' rx='1' opacity='0.25' />
        </>
      ) : (
        <>
          <rect width='44' height='6' rx='1' opacity='0.8' />
          <rect y='7' width='10' height='21' rx='1' opacity='0.22' />
        </>
      )}
    </svg>
  );
}

function PackPreviewSwatch({ pack }: { pack: ShadcnThemePack }) {
  return (
    <span
      aria-hidden='true'
      className='inline-flex size-6 shrink-0 items-center justify-center rounded border border-border/70'
      style={{ backgroundColor: pack.defaults.colorPrimary }}
    >
      <span className='size-2 rounded-full bg-white/85' />
    </span>
  );
}

export interface AppearanceControlsProps {
  theme: ShadcnThemeContextValue;
  compact?: boolean;
}

export function AppearanceControls({ theme, compact = false }: AppearanceControlsProps) {
  const { settings, activePack, themePacks } = theme;
  const radiusLabels = activePack.radiusLabels;

  return (
    <div data-slot='appearance-controls' className={cn('space-y-6', compact && 'space-y-5')}>
      {/* 1. Theme Packs */}
      <section className='space-y-2.5'>
        <div className='flex items-center justify-between'>
          <div>
            <h3 className='text-sm font-medium text-foreground'>视觉主题包</h3>
            <p className='text-xs text-muted-foreground'>纯 CSS 变量瞬切，无刷新闪烁</p>
          </div>
          <Button
            type='button'
            variant='ghost'
            size='xs'
            onClick={() => theme.applyUiStyle(settings.uiStyle)}
            className='text-xs text-muted-foreground'
          >
            <ResetIcon className='size-3' />
            还原包默认
          </Button>
        </div>
        <div className='grid grid-cols-2 gap-2'>
          {themePacks.map((pack) => {
            const selected = settings.uiStyle === pack.id;
            return (
              <button
                key={pack.id}
                type='button'
                aria-pressed={selected}
                onClick={() => theme.applyUiStyle(pack.id)}
                className={cn(
                  'flex items-start gap-2.5 rounded-md border p-2.5 text-left transition-colors',
                  selected
                    ? 'border-primary bg-primary/5 text-foreground'
                    : 'border-border bg-card text-foreground hover:border-foreground/30 hover:bg-accent/40',
                )}
              >
                <PackPreviewSwatch pack={pack} />
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center justify-between gap-1'>
                    <span className='truncate text-xs font-medium'>{pack.name}</span>
                    {selected ? <CheckIcon className='size-3.5 shrink-0 text-primary' /> : null}
                  </div>
                  <p className='mt-0.5 line-clamp-1 text-[11px] text-muted-foreground'>{pack.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Modern Base UI Layouts */}
      <section className='space-y-2.5'>
        <div>
          <h3 className='text-sm font-medium text-foreground'>导航与壳层布局</h3>
          <p className='text-xs text-muted-foreground'>全部基于 Base UI 原语构建</p>
        </div>
        <div className={cn('grid grid-cols-1 gap-2', !compact && 'sm:grid-cols-2')}>
          {modernShells.map((shell) => {
            const selected = settings.navLayout === shell.mode;
            return (
              <button
                key={shell.mode}
                type='button'
                aria-pressed={selected}
                onClick={() => theme.updateLayoutPreferences({ navLayout: shell.mode })}
                className={cn(
                  'flex items-center gap-2.5 rounded-md border p-2.5 text-left transition-colors',
                  selected
                    ? 'border-primary bg-primary/5 text-foreground'
                    : 'border-border bg-card text-foreground hover:border-foreground/30 hover:bg-accent/40',
                )}
              >
                <LayoutThumbnail mode={shell.mode} />
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center justify-between gap-1'>
                    <span className='truncate text-xs font-medium'>{shell.label}</span>
                    {selected ? <CheckIcon className='size-3.5 shrink-0 text-primary' /> : null}
                  </div>
                  <p className='mt-0.5 line-clamp-1 text-[11px] text-muted-foreground'>{SHELL_DESCRIPTIONS[shell.mode]}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Theme Mode */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>明暗模式</h3>
        <SegmentedControl<ThemeMode>
          className='w-full [&>button]:flex-1'
          value={settings.themeMode}
          onChange={(themeMode) => theme.updateThemePreferences({ themeMode })}
          options={[
            { label: '跟随系统', value: 'system' },
            { label: '浅色', value: 'light' },
            { label: '深色', value: 'dark' },
          ]}
        />
      </section>

      {/* 4. Brand Color */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>品牌主色</h3>
        <ColorSwatchPicker
          value={settings.colorPrimary}
          onChange={(colorPrimary) => theme.updateThemePreferences({ colorPrimary })}
          colors={SHADCN_COLOR_PRESETS}
        />
      </section>

      {/* 5. Radius Preset (pack-accurate px labels) */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>圆角风格</h3>
        <SegmentedControl<UiRadiusPreset>
          className='w-full [&>button]:flex-1'
          value={settings.radiusPreset}
          onChange={(radiusPreset) => theme.updateThemePreferences({ radiusPreset })}
          options={[
            { label: radiusLabels.sharp, value: 'sharp' },
            { label: radiusLabels.medium, value: 'medium' },
            { label: radiusLabels.round, value: 'round' },
          ]}
        />
      </section>

      {/* 6. Density */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>界面密度</h3>
        <SegmentedControl<UiDensity>
          className='w-full [&>button]:flex-1'
          value={settings.density}
          onChange={(density) => theme.updateThemePreferences({ density })}
          options={[
            { label: '紧凑', value: 'compact' },
            { label: '舒适', value: 'comfortable' },
            { label: '宽松', value: 'spacious' },
          ]}
        />
      </section>

      {/* 7. Surface Style */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>表面材质</h3>
        <SegmentedControl<UiSurfaceStyle>
          className='w-full [&>button]:flex-1'
          value={settings.surfaceStyle}
          onChange={(surfaceStyle) => theme.updateThemePreferences({ surfaceStyle })}
          options={[
            { label: '细线边框', value: 'bordered' },
            { label: '轻柔悬浮', value: 'elevated' },
            { label: '极简无框', value: 'minimal' },
          ]}
        />
      </section>

      {/* 8. Content Width */}
      <section className='space-y-2'>
        <h3 className='text-sm font-medium text-foreground'>内容宽度</h3>
        <SegmentedControl<'fixed' | 'fluid'>
          className='w-full [&>button]:flex-1'
          value={settings.contentWidth}
          onChange={(contentWidth) => theme.updateLayoutPreferences({ contentWidth })}
          options={[
            { label: '定宽居中', value: 'fixed' },
            { label: '撑满全宽', value: 'fluid' },
          ]}
        />
      </section>
    </div>
  );
}
