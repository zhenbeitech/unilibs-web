import { describe, expect, it } from 'vitest';
import { theme as antdTheme } from 'antd';
import type { MappingAlgorithm } from 'antd';

import { AIRY_THEME_PACK, CLASSIC_THEME_PACK, CLERK_THEME_PACK, LINEAR_THEME_PACK, SUPABASE_THEME_PACK } from './theme-packs';
import { createUnilibsAlgorithms, createUnilibsThemeConfig } from './theme-config';

function deriveTokens(algorithms: Array<MappingAlgorithm>) {
  let result: ReturnType<MappingAlgorithm> | undefined;
  for (const algorithm of algorithms) {
    result = algorithm(antdTheme.defaultSeed, result);
  }
  if (!result) throw new Error('Theme algorithms did not produce a token map');
  return result;
}

describe('createUnilibsThemeConfig', () => {
  it('builds clerk light theme tokens with zinc inset canvas, 8px radius, and 34px control/menu height', () => {
    const config = createUnilibsThemeConfig({
      colorPrimary: '#6c47ff',
      compact: false,
      isDarkMode: false,
      themePack: CLERK_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });

    expect(config.token?.colorPrimary).toBe('#6c47ff');
    expect(config.token?.colorBgLayout).toBe('#f5f5f8');
    expect(config.token?.colorBgContainer).toBe('#ffffff');
    expect(config.token?.borderRadius).toBe(8);
    expect(config.token?.controlHeight).toBe(34);
    expect(config.components?.Layout?.headerHeight).toBe(56);
    expect(config.components?.Menu?.itemHeight).toBe(34);
    expect(config.components?.Table?.headerBg).toBe('#f4f4f7');
    expect(config.components?.Table?.headerColor).toBe('#52525b');
  });

  it('builds linear dark monochrome theme with inverted light primary and obsidian dark surfaces', () => {
    const config = createUnilibsThemeConfig({
      colorPrimary: '#18181b',
      compact: false,
      isDarkMode: true,
      themePack: LINEAR_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'sharp',
      surfaceStyle: 'bordered',
    });

    expect(config.token?.colorPrimary).toBe('#fafafa');
    expect(config.token?.colorTextLightSolid).toBe('#09090b');
    expect(config.token?.colorBgLayout).toBe('#0a0a0a');
    expect(config.token?.colorBgContainer).toBe('#111113');
    expect(config.token?.colorBgElevated).toBe('#18181b');
    expect(config.token?.colorBorder).toBe('#27272a');
  });

  it('maps radiusPreset sharp/medium/round and density compact/comfortable/spacious cleanly', () => {
    const roundSpacious = createUnilibsThemeConfig({
      colorPrimary: '#ff3b5c',
      compact: false,
      isDarkMode: false,
      themePack: AIRY_THEME_PACK,
      density: 'spacious',
      radiusPreset: 'round',
      surfaceStyle: 'elevated',
    });
    expect(roundSpacious.token?.borderRadius).toBe(12);
    expect(roundSpacious.token?.borderRadiusLG).toBe(16);
    expect(roundSpacious.token?.controlHeight).toBe(38);
    expect(roundSpacious.components?.Table?.cellPaddingBlock).toBe(14);
    expect(roundSpacious.components?.Card?.bodyPadding).toBe(24);

    const sharpCompact = createUnilibsThemeConfig({
      colorPrimary: '#1677ff',
      compact: true,
      isDarkMode: false,
      themePack: CLASSIC_THEME_PACK,
      density: 'compact',
      radiusPreset: 'sharp',
      surfaceStyle: 'bordered',
    });
    expect(sharpCompact.token?.borderRadius).toBe(4);
    expect(sharpCompact.token?.borderRadiusLG).toBe(6);
    expect(sharpCompact.token?.controlHeight).toBe(30);
    expect(sharpCompact.components?.Table?.cellPaddingBlock).toBe(8);
  });

  it('preserves Ant Design native dark/light derivation when using classic pack', () => {
    const config = createUnilibsThemeConfig({
      colorPrimary: '#1677ff',
      compact: true,
      isDarkMode: true,
      themePack: CLASSIC_THEME_PACK,
      density: 'compact',
      radiusPreset: 'sharp',
      surfaceStyle: 'bordered',
    });
    expect(config.token?.colorBgLayout).toBeUndefined();
    expect(config.token?.colorBgContainer).toBeUndefined();

    const darkDerived = deriveTokens(createUnilibsAlgorithms({ isDarkMode: true, compact: true, density: 'compact', radiusPreset: 'sharp' }));
    const antdDark = deriveTokens([antdTheme.darkAlgorithm, antdTheme.compactAlgorithm]);
    expect(darkDerived.colorBgBase).toBe(antdDark.colorBgBase);
    expect(darkDerived.colorBgContainer).toBe(antdDark.colorBgContainer);
  });

  it('compiles supabase pack with 6/4/8px radius, 32px controlHeight, 48px header, and no compactAlgorithm on comfortable', () => {
    const darkConfig = createUnilibsThemeConfig({
      colorPrimary: '#3ecf8e',
      compact: false,
      isDarkMode: true,
      themePack: SUPABASE_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });
    const darkAlgorithms = Array.isArray(darkConfig.algorithm) ? darkConfig.algorithm : [darkConfig.algorithm];
    expect(darkAlgorithms).not.toContain(antdTheme.compactAlgorithm);
    expect(darkConfig.token?.colorBgLayout).toBe('#121212');
    expect(darkConfig.token?.colorBgContainer).toBe('#1f1f1f');
    expect(darkConfig.token?.borderRadius).toBe(6);
    expect(darkConfig.token?.borderRadiusSM).toBe(4);
    expect(darkConfig.token?.borderRadiusLG).toBe(8);
    expect(darkConfig.token?.controlHeight).toBe(32);
    expect(darkConfig.token?.controlHeightSM).toBe(26);
    expect(darkConfig.token?.controlHeightLG).toBe(38);
    expect(darkConfig.components?.Layout?.headerHeight).toBe(48);
    expect(darkConfig.components?.Card?.bodyPadding).toBe(20);
    expect(darkConfig.components?.Table?.cellPaddingBlock).toBe(11);
    expect(darkConfig.components?.Tabs?.inkBarColor).toBe('#fafafa');

    const lightConfig = createUnilibsThemeConfig({
      colorPrimary: '#3ecf8e',
      compact: false,
      isDarkMode: false,
      themePack: SUPABASE_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });
    expect(lightConfig.token?.colorBgLayout).toBe('#f8f8f8');
    expect(lightConfig.token?.colorBgContainer).toBe('#ffffff');
    expect(lightConfig.components?.Tabs?.inkBarColor).toBe('#171717');
  });

  it('scales supabase radiusPreset (sharp=4, medium=6, round=10) and enables compactAlgorithm only on compact density', () => {
    const sharp = createUnilibsThemeConfig({
      colorPrimary: '#3ecf8e',
      compact: true,
      isDarkMode: true,
      themePack: SUPABASE_THEME_PACK,
      density: 'compact',
      radiusPreset: 'sharp',
    });
    expect(sharp.token?.borderRadius).toBe(4);
    expect(sharp.token?.controlHeight).toBe(28);
    expect(Array.isArray(sharp.algorithm) ? sharp.algorithm : []).toContain(antdTheme.compactAlgorithm);

    const round = createUnilibsThemeConfig({
      colorPrimary: '#3ecf8e',
      compact: false,
      isDarkMode: true,
      themePack: SUPABASE_THEME_PACK,
      density: 'spacious',
      radiusPreset: 'round',
    });
    expect(round.token?.borderRadius).toBe(10);
    expect(round.token?.borderRadiusLG).toBe(12);
    expect(round.token?.controlHeight).toBe(36);
  });
});
