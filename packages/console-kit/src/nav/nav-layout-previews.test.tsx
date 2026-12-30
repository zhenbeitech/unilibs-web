/**
 * 偏好设置预览线框测试（2026-10-07 自家族 console 上移随迁）：
 * 工厂绑定（缺省算法族/白名单裁剪回落）、siderTheme 驱动侧栏取色、
 * 自定义算法族注入经 token 派生真实生效。
 */

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { theme as antdTheme } from 'antd';

import { builtinNavLayouts } from './builtin-nav-layouts';
import { createNavLayoutPreviews } from './nav-layout-previews';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积（同 shells 惯例）
afterEach(cleanup);

describe('createNavLayoutPreviews（偏好设置预览线框工厂）', () => {
  it('缺省绑定：注册表全部模式 + 导航主题亮/暗变体均渲染出线框 SVG', () => {
    const { NavLayoutPreview, NavThemePreview } = createNavLayoutPreviews();

    for (const definition of builtinNavLayouts) {
      const { container, unmount } = render(<NavLayoutPreview mode={definition.mode} />);
      expect(container.querySelector('svg'), `${definition.mode} 缺预览线框`).not.toBeNull();
      unmount();
    }

    for (const variant of ['light', 'dark'] as const) {
      const { container, unmount } = render(<NavThemePreview variant={variant} />);
      expect(container.querySelector('svg'), `${variant} 变体缺预览线框`).not.toBeNull();
      unmount();
    }
  });

  it('siderTheme 驱动侧栏取色：dark 与 light 输出不同（侧栏区随宿主 siderTheme）', () => {
    const { NavLayoutPreview } = createNavLayoutPreviews();

    const light = render(<NavLayoutPreview mode='mixed' siderTheme='light' />);
    const dark = render(<NavLayoutPreview mode='mixed' siderTheme='dark' />);

    expect(light.container.innerHTML).not.toBe(dark.container.innerHTML);
    light.unmount();
    dark.unmount();
  });

  it('modes 白名单裁剪：未列入模式回落 classic（与 classic 输出逐字节一致，永不缺图）', () => {
    const trimmed = createNavLayoutPreviews({ modes: ['classic'] });
    const full = createNavLayoutPreviews();

    const fallback = render(<trimmed.NavLayoutPreview mode='rail' />);
    const classic = render(<full.NavLayoutPreview mode='classic' />);

    expect(fallback.container.innerHTML).toBe(classic.container.innerHTML);
    fallback.unmount();
    classic.unmount();
  });

  it('自定义算法族注入生效：亮色变体经注入的暗色算法派生出暗色 token', () => {
    const swapped = createNavLayoutPreviews({
      createAlgorithms: ({ isDarkMode }) => [isDarkMode ? antdTheme.defaultAlgorithm : antdTheme.darkAlgorithm],
    });
    const defaults = createNavLayoutPreviews();

    const swappedLight = render(<swapped.NavThemePreview variant='light' />);
    const defaultLight = render(<defaults.NavThemePreview variant='light' />);

    // 注入经 token 派生真实生效：亮变体侧栏表面（colorBgContainer 槽位）输出暗算法色值
    expect(swappedLight.container.innerHTML).toContain('fill="#141414"');
    expect(defaultLight.container.innerHTML).not.toContain('fill="#141414"');
    expect(swappedLight.container.innerHTML).not.toBe(defaultLight.container.innerHTML);
    swappedLight.unmount();
    defaultLight.unmount();
  });

  it('算法端口契约：注入的工厂收到 kit 钉死的 { compact: false, isDarkMode }（宿主免包闭包钉字面量）', () => {
    const received: Array<{ compact: unknown; isDarkMode: boolean }> = [];
    const { NavThemePreview } = createNavLayoutPreviews({
      createAlgorithms: (input) => {
        received.push(input);
        return [antdTheme.defaultAlgorithm];
      },
    });

    const light = render(<NavThemePreview variant='light' />);
    light.unmount();

    expect(received).toEqual([{ compact: false, isDarkMode: false }]);
  });
});
