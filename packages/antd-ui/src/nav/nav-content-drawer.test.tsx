import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { NavContentDrawer, resolveNavContentContainer } from './nav-content-drawer';

// vitest 未开 globals，RTL 自动 cleanup 不生效，须手动清理（同包内惯例）
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/** 造一个 Shell 内容区替身（五 Shell 唯一的 data-nav-scroll-mode 标记） */
function mountShellContent() {
  const content = document.createElement('div');
  content.setAttribute('data-nav-scroll-mode', 'viewport');
  document.body.append(content);
  return content;
}

function drawerRoot(): HTMLElement {
  return screen.getByText('筛选').closest('.ant-drawer') as HTMLElement;
}

describe('resolveNavContentContainer（锚点解析）', () => {
  it('命中 Shell 内容区：返回 data-nav-scroll-mode 标记元素', () => {
    const content = mountShellContent();

    expect(resolveNavContentContainer()).toBe(content);
  });

  it('Shell 外环境：回落 body 直挂', () => {
    expect(resolveNavContentContainer()).toBe(document.body);
  });
});

describe('NavContentDrawer（内容区停靠抽屉）', () => {
  it('open 时停靠进 Shell 内容区容器，默认左缘、zIndex 缺省 12', () => {
    const content = mountShellContent();

    render(<NavContentDrawer open title='筛选'>条件面</NavContentDrawer>);

    const root = drawerRoot();
    expect(content.contains(root)).toBe(true);
    expect(root.style.zIndex).toBe('12');
    expect(root.className).toContain('dockedLeft');
  });

  it('无 Shell 环境：回落 body 直挂（行为与上抽前 console 兜底一致）', () => {
    render(<NavContentDrawer open title='筛选'>条件面</NavContentDrawer>);

    expect(document.body.querySelector('.ant-drawer')).not.toBeNull();
  });

  it('placement=right：换停靠右缘（投影/关闭钮耳 tab 随类翻转）', () => {
    mountShellContent();

    render(
      <NavContentDrawer open title='筛选' placement='right'>
        条件面
      </NavContentDrawer>,
    );

    expect(drawerRoot().className).toContain('dockedRight');
  });

  it('rootClassName 与业务类合并、zIndex 可覆盖', () => {
    mountShellContent();

    render(
      <NavContentDrawer open title='筛选' zIndex={10} rootClassName='biz-root'>
        条件面
      </NavContentDrawer>,
    );

    const root = drawerRoot();
    expect(root.className).toContain('biz-root');
    expect(root.style.zIndex).toBe('10');
  });
});
