/**
 * preferences schema 用例：
 *
 * - 默认值与主题色板基线（createDefaultSettings 注入式主色 + uiStyle 显式 classic）；
 * - UiStyle 预设注册表（2026-10-12 theme-abstraction 设计）：classic 无 seeds，
 *   airy 自带种子（colorPrimary #ff3b5c + 关紧凑算法），cssScope 挂 dataset 用；
 * - utils 镜像等价（@zhenbei/unilibs-web-utils/preferences 同名同形，结构漂移即测试红）。
 */

import { describe, expect, expectTypeOf, it } from 'vitest';

import {
  UI_STYLE_PRESETS,
  createDefaultSettings,
} from './schema';
import type { ThemePreferenceSettings, ThemeSettings, UiStyleId, UiStylePreset } from './schema';
import { UI_STYLE_PRESETS as MIRROR_UI_STYLE_PRESETS, defaultSettings as mirrorDefaultSettings } from '@zhenbei/unilibs-web-utils';
import type {
  ThemePreferenceSettings as MirrorThemePreferenceSettings,
  ThemeSettings as MirrorThemeSettings,
  UiStyleId as MirrorUiStyleId,
  UiStylePreset as MirrorUiStylePreset,
} from '@zhenbei/unilibs-web-utils';

describe('createDefaultSettings', () => {
  it('显式携带 uiStyle:classic（读路径缺省基线，存量宿主零破坏）', () => {
    expect(createDefaultSettings('#1677ff').uiStyle).toBe('classic');
  });

  it('主色经入参注入，kit 不内置品牌色', () => {
    expect(createDefaultSettings('#ff3b5c').colorPrimary).toBe('#ff3b5c');
  });
});

describe('UI_STYLE_PRESETS', () => {
  it('注册 classic 与 airy 两项，id 顺序即抽屉展示顺序', () => {
    expect(UI_STYLE_PRESETS.map((preset) => preset.id)).toEqual(['classic', 'airy']);
  });

  it('classic 无 seeds 无 cssScope（不动颜色、不挂 dataset）', () => {
    const classic = UI_STYLE_PRESETS.find((preset) => preset.id === 'classic');

    expect(classic?.name).toBe('经典');
    expect(classic?.seeds).toBeUndefined();
    expect(classic?.cssScope).toBeUndefined();
  });

  it('airy 自带种子：cssScope=airy + colorPrimary #ff3b5c + compactAlgorithm false（明快=关紧凑）', () => {
    const airy = UI_STYLE_PRESETS.find((preset) => preset.id === 'airy');

    expect(airy?.name).toBe('明快');
    expect(airy?.cssScope).toBe('airy');
    expect(airy?.seeds?.colorPrimary).toBe('#ff3b5c');
    expect(airy?.seeds?.compactAlgorithm).toBe(false);
  });
});

describe('uiStyle 类型面（可选字段，编译期断言）', () => {
  it('ThemeSettings / ThemePreferenceSettings 均接受可选 uiStyle，缺省不写即合法', () => {
    const defaults = createDefaultSettings('#1677ff');
    const withoutUiStyle: ThemeSettings = { ...defaults };
    delete withoutUiStyle.uiStyle;

    const preferences: ThemePreferenceSettings = {
      themeMode: 'system',
      colorPrimary: '#1677ff',
      compactAlgorithm: true,
    };

    expect(withoutUiStyle.uiStyle).toBeUndefined();
    expect(preferences.uiStyle).toBeUndefined();
  });

  it('UiStylePreset 形状可承载宿主覆写预设（工厂注入面）', () => {
    const custom: UiStylePreset = { id: 'airy', name: '明快', cssScope: 'airy', seeds: { colorPrimary: '#1b68eb', compactAlgorithm: false } };

    const id: UiStyleId = custom.id;
    expect(id).toBe('airy');
  });
});

describe('utils 镜像等价（@zhenbei/unilibs-web-utils/preferences 同名同形，结构漂移即红）', () => {
  it('UI_STYLE_PRESETS 两侧深等价（预设是数据，镜像漂移即测试红）', () => {
    expect(JSON.parse(JSON.stringify(MIRROR_UI_STYLE_PRESETS))).toEqual(JSON.parse(JSON.stringify(UI_STYLE_PRESETS)));
  });

  it('镜像 defaultSettings 显式 uiStyle:classic（与 kit createDefaultSettings 同基线）', () => {
    expect(mirrorDefaultSettings.uiStyle).toBe('classic');
  });

  it('类型级互 assignable：kit 权威源 ↔ utils 镜像同名结构精确同形（由包 typecheck 门兜住）', () => {
    expectTypeOf<MirrorThemeSettings>().toEqualTypeOf<ThemeSettings>();
    expectTypeOf<MirrorThemePreferenceSettings>().toEqualTypeOf<ThemePreferenceSettings>();
    expectTypeOf<MirrorUiStyleId>().toEqualTypeOf<UiStyleId>();
    expectTypeOf<MirrorUiStylePreset>().toEqualTypeOf<UiStylePreset>();
  });
});
