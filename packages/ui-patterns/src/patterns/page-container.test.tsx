// @vitest-environment jsdom
/** ContentSurface 家族契约：统一 16px 纵向间距（2026-10-07 家族裁决入 kit 正本）与 bare/carded 双形态。 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// 本测试只覆盖 ContentSurface；PageContainer 的 pro-components 是 CJS lib，
// mock 掉避免其进编译图（硬约束 D 同源问题）
vi.mock('@ant-design/pro-components', () => ({ PageContainer: () => null }));

import { ContentSurface } from './page-container';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

describe('ContentSurface', () => {
  it('carded 形态：卡面 + 内容 Flex vertical 16px 间距', () => {
    const { container } = render(
      <ContentSurface>
        <p>甲</p>
        <p>乙</p>
      </ContentSurface>,
    );
    expect(screen.getByText('甲')).toBeTruthy();
    const flex = container.querySelector('.ant-flex-vertical');
    expect(flex).toBeTruthy();
    expect(flex?.getAttribute('style')).toContain('gap: 16px');
    expect(flex?.querySelector('p')).toBeTruthy();
  });

  it('bare 形态（padding=none）：无卡面，Flex 间距与 narrow 宽度语义保留', () => {
    const { container } = render(
      <ContentSurface padding='none' width='narrow'>
        <p>裸</p>
      </ContentSurface>,
    );
    const flex = container.querySelector('.ant-flex-vertical');
    expect(flex).toBeTruthy();
    expect(flex?.getAttribute('style')).toContain('gap: 16px');
    expect(flex?.className).toContain('max-w-5xl');
    // bare 不带卡面描边
    expect(flex?.className).not.toContain('border');
  });
});
