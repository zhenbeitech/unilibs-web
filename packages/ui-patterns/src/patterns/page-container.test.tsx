// @vitest-environment jsdom
/** ContentSurface & PageContainer 契约：统一 16px 纵向间距、AntD 原生 PageContainer（摆脱 ProPageContainer 暗→亮标题残留）。 */
import { cleanup, render, screen } from '@testing-library/react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { afterEach, describe, expect, it } from 'vitest';

import { ContentSurface, PageContainer } from './page-container';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理避免跨用例 DOM 累积
afterEach(cleanup);

describe('PageContainer', () => {
  it('renders title, subTitle, content, extra natively without ProPageContainer and survives dark -> light toggle cleanly', () => {
    const { container, rerender } = render(
      <ConfigProvider theme={{ algorithm: antdTheme.darkAlgorithm }}>
        <PageContainer title='系统管理仪表盘' subTitle='总览' content={<span>欢迎回来</span>} extra={<button type='button'>刷新</button>}>
          <div>正文内容</div>
        </PageContainer>
      </ConfigProvider>,
    );

    expect(screen.getByText('系统管理仪表盘')).toBeTruthy();
    expect(screen.getByText('欢迎回来')).toBeTruthy();
    expect(screen.getByText('刷新')).toBeTruthy();
    expect(container.querySelector('.ant-pro-page-container')).toBeNull();

    rerender(
      <ConfigProvider theme={{ algorithm: antdTheme.defaultAlgorithm }}>
        <PageContainer title='系统管理仪表盘' subTitle='总览' content={<span>欢迎回来</span>}>
          <div>正文内容</div>
        </PageContainer>
      </ConfigProvider>,
    );

    expect(screen.getByText('系统管理仪表盘')).toBeTruthy();
    expect(container.querySelector('.ant-pro-page-container')).toBeNull();
  });

  it('renders tabList-only, onBack-only, and ReactNode title without empty heading', () => {
    const onBack = () => {};
    const { container, rerender } = render(
      <PageContainer tabList={[{ key: 'a', tab: '标签 A' }, { key: 'b', tab: '标签 B' }]} tabActiveKey='a'>
        <div>内容</div>
      </PageContainer>,
    );
    expect(screen.getByText('标签 A')).toBeTruthy();
    expect(screen.getByText('标签 B')).toBeTruthy();

    rerender(
      <PageContainer onBack={onBack}>
        <div>返回内容</div>
      </PageContainer>,
    );
    expect(container.querySelector('button')).toBeTruthy();

    rerender(
      <PageContainer title={<span data-testid='custom-title'>自定义节点标题</span>}>
        <div>节点内容</div>
      </PageContainer>,
    );
    expect(screen.getByTestId('custom-title')).toBeTruthy();
    const h4s = container.querySelectorAll('h4');
    expect(h4s.length).toBe(1);
    expect(h4s[0]?.textContent).toContain('自定义节点标题');
  });
});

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
