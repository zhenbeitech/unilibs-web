import { describe, expect, it } from 'vitest';
import { theme as antdTheme } from 'antd';
import type { MappingAlgorithm } from 'antd';

import { AIRY_THEME_PACK, CLASSIC_THEME_PACK, LINEAR_THEME_PACK } from './theme-packs';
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
  it('builds linear light theme tokens with slate canvas, 8px radius, and 34px control height', () => {
    const config = createUnilibsThemeConfig({
      colorPrimary: '#4f46e5',
      compact: false,
      isDarkMode: false,
      themePack: LINEAR_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });

    expect(config.token?.colorPrimary).toBe('#4f46e5');
    expect(config.token?.colorBgLayout).toBe('#f8fafc');
    expect(config.token?.colorBgContainer).toBe('#ffffff');
    expect(config.token?.borderRadius).toBe(8);
    expect(config.token?.controlHeight).toBe(34);
    expect(config.components?.Layout?.headerHeight).toBe(56);
    expect(config.components?.Menu?.itemHeight).toBe(38);
    expect(config.components?.Table?.headerBg).toBe('#f8fafc');
  });

  it('builds linear dark theme tokens with cool slate dark surfaces (not pitch black)', () => {
    const config = createUnilibsThemeConfig({
      colorPrimary: '#4f46e5',
      compact: false,
      isDarkMode: true,
      themePack: LINEAR_THEME_PACK,
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });

    expect(config.token?.colorBgLayout).toBe('#0b0e14');
    expect(config.token?.colorBgContainer).toBe('#121620');
    expect(config.token?.colorBgElevated).toBe('#181d2a');
    expect(config.token?.colorBorder).toBe('#252c3d');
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
});
