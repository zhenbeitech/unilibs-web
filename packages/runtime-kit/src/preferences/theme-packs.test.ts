import { describe, expect, it } from 'vitest';

import { MODERN_COLOR_PRESETS, UI_STYLE_PRESETS, createDefaultSettings } from './schema';
import { BUILTIN_THEME_PACKS, findThemePack } from './theme-packs';
import { exportThemeProfile, parseThemeProfile } from './profile-serialization';

describe('BUILTIN_THEME_PACKS', () => {
  it('exposes 4 curated theme packs in canonical order', () => {
    expect(BUILTIN_THEME_PACKS.map((p) => p.id)).toEqual(['linear', 'airy', 'studio', 'classic']);
    for (const pack of BUILTIN_THEME_PACKS) {
      expect(pack.schemaVersion).toBe(1);
      expect(pack.name.length).toBeGreaterThan(0);
      expect(pack.description.length).toBeGreaterThan(0);
      expect(pack.preview.light.canvas).toMatch(/^#/);
      expect(pack.preview.dark.canvas).toMatch(/^#/);
    }
  });

  it('defines linear pack with modern slate light/dark palettes and comfortable medium defaults', () => {
    const linear = findThemePack(BUILTIN_THEME_PACKS, 'linear');
    expect(linear?.defaults).toMatchObject({
      colorPrimary: '#4f46e5',
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });
    expect(linear?.light?.bgLayout).toBe('#f8fafc');
    expect(linear?.light?.bgContainer).toBe('#ffffff');
    expect(linear?.dark?.bgLayout).toBe('#0b0e14');
    expect(linear?.dark?.bgContainer).toBe('#121620');
  });

  it('keeps legacy UI_STYLE_PRESETS strictly classic + airy and provides 10 modern color presets', () => {
    expect(UI_STYLE_PRESETS.map((p) => p.id)).toEqual(['classic', 'airy']);
    expect(MODERN_COLOR_PRESETS).toHaveLength(10);
    expect(MODERN_COLOR_PRESETS[0].color).toBe('#4f46e5');
  });
});

describe('PortableThemeProfile serialization', () => {
  it('exports portable fields and excludes personal display/chrome flags', () => {
    const settings = {
      ...createDefaultSettings('#4f46e5'),
      uiStyle: 'linear' as const,
      themeMode: 'dark' as const,
      density: 'comfortable' as const,
      radiusPreset: 'medium' as const,
      surfaceStyle: 'elevated' as const,
      navTheme: 'dark' as const,
      navLayout: 'mixed' as const,
      grayMode: true,
      colorWeak: true,
      fixedHeader: true,
    };

    const profile = exportThemeProfile(settings);
    expect(profile).toEqual({
      schemaVersion: 1,
      uiStyle: 'linear',
      themeMode: 'dark',
      colorPrimary: '#4f46e5',
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'elevated',
      navTheme: 'dark',
      navLayout: 'mixed',
    });
    expect('grayMode' in profile).toBe(false);
    expect('fixedHeader' in profile).toBe(false);
  });

  it('round-trips valid JSON profiles', () => {
    const profile = exportThemeProfile({
      ...createDefaultSettings('#0d9488'),
      uiStyle: 'studio',
      density: 'spacious',
      radiusPreset: 'round',
      surfaceStyle: 'minimal',
    });

    const parsed = parseThemeProfile(JSON.stringify(profile), {
      allowedPackIds: BUILTIN_THEME_PACKS.map((p) => p.id),
      allowedNavLayouts: ['classic', 'mixed', 'top', 'rail', 'workspace'],
    });
    expect(parsed).toEqual(profile);
  });

  it('rejects malformed JSON, CSS injection colors, invalid enums, and unknown pack ids', () => {
    expect(parseThemeProfile('{invalid')).toBeNull();
    expect(parseThemeProfile('[]')).toBeNull();
    expect(parseThemeProfile(JSON.stringify({ schemaVersion: 1, colorPrimary: 'red; background:url(evil)' }))).toBeNull();
    expect(parseThemeProfile(JSON.stringify({ schemaVersion: 1, density: 'huge' }))).toBeNull();
    expect(parseThemeProfile(JSON.stringify({ schemaVersion: 1, radiusPreset: 'pill' }))).toBeNull();
    expect(parseThemeProfile(JSON.stringify({ schemaVersion: 1, surfaceStyle: 'glass' }))).toBeNull();
    expect(
      parseThemeProfile(JSON.stringify({ schemaVersion: 1, uiStyle: 'nonexistent', colorPrimary: '#4f46e5' }), {
        allowedPackIds: ['linear', 'classic'],
      }),
    ).toBeNull();
  });

  it('strips unsupported navLayout on import while preserving valid fields', () => {
    const parsed = parseThemeProfile(
      JSON.stringify({
        schemaVersion: 1,
        uiStyle: 'linear',
        colorPrimary: '#4f46e5',
        density: 'comfortable',
        radiusPreset: 'medium',
        surfaceStyle: 'bordered',
        navLayout: 'rail',
      }),
      { allowedPackIds: ['linear'], allowedNavLayouts: ['classic', 'mixed'] },
    );

    expect(parsed).not.toBeNull();
    expect(parsed?.navLayout).toBeUndefined();
    expect(parsed?.uiStyle).toBe('linear');
    expect(parsed?.colorPrimary).toBe('#4f46e5');
  });
});
