import { describe, expect, it } from 'vitest';

import { MODERN_COLOR_PRESETS, UI_STYLE_PRESETS, createDefaultSettings } from './schema';
import { BUILTIN_THEME_PACKS, SUPABASE_THEME_PACK, findThemePack } from './theme-packs';
import { exportThemeProfile, parseThemeProfile } from './profile-serialization';

describe('BUILTIN_THEME_PACKS', () => {
  it('exposes 5 curated theme packs in canonical order with supabase first', () => {
    expect(BUILTIN_THEME_PACKS.map((p) => p.id)).toEqual(['supabase', 'clerk', 'linear', 'stripe', 'classic']);
    for (const pack of BUILTIN_THEME_PACKS) {
      expect(pack.schemaVersion).toBe(1);
      expect(pack.name.length).toBeGreaterThan(0);
      expect(pack.description.length).toBeGreaterThan(0);
      expect(pack.preview.light.canvas).toMatch(/^#/);
      expect(pack.preview.dark.canvas).toMatch(/^#/);
    }
  });

  it('defines supabase pack with exact neutral dark/light palettes and emerald primary', () => {
    const supabase = findThemePack(BUILTIN_THEME_PACKS, 'supabase');
    expect(supabase).toBe(SUPABASE_THEME_PACK);
    expect(supabase?.defaults).toMatchObject({
      colorPrimary: '#3ecf8e',
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });
    expect(supabase?.dark).toMatchObject({
      bgLayout: '#121212',
      sidebarBg: '#171717',
      bgContainer: '#1f1f1f',
      border: '#2e2e2e',
      textHeading: '#fafafa',
      tableHeaderBg: '#1f1f1f',
    });
    expect(supabase?.light).toMatchObject({
      bgLayout: '#f8f8f8',
      sidebarBg: '#fcfcfc',
      bgContainer: '#ffffff',
      border: '#dfdfdf',
      textHeading: '#171717',
      tableHeaderBg: '#f3f3f3',
    });
  });

  it('defines clerk pack with inset zinc outer chrome + crisp white workspace and violet primary', () => {
    const clerk = findThemePack(BUILTIN_THEME_PACKS, 'clerk');
    expect(clerk?.defaults).toMatchObject({
      colorPrimary: '#6c47ff',
      density: 'comfortable',
      radiusPreset: 'medium',
      surfaceStyle: 'bordered',
    });
    expect(clerk?.light?.bgLayout).toBe('#f5f5f8');
    expect(clerk?.light?.bgContainer).toBe('#ffffff');
    expect(clerk?.dark?.bgLayout).toBe('#09090b');
    expect(clerk?.dark?.bgContainer).toBe('#111114');
  });

  it('keeps legacy UI_STYLE_PRESETS strictly classic + airy and provides 11 modern color presets with emerald first', () => {
    expect(UI_STYLE_PRESETS.map((p) => p.id)).toEqual(['classic', 'airy']);
    expect(MODERN_COLOR_PRESETS).toHaveLength(11);
    expect(MODERN_COLOR_PRESETS[0].color).toBe('#3ecf8e');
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
      ...createDefaultSettings('#635bff'),
      uiStyle: 'stripe',
      density: 'spacious',
      radiusPreset: 'round',
      surfaceStyle: 'elevated',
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
