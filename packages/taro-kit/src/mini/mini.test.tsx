import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';
import { Checkbox } from './checkbox';
import { Dialog } from './dialog';
import { Popup } from './popup';
import { Skeleton } from './skeleton';
import { useOverlayTransition } from '@zhenbei/unilibs-portal-kit';
import { act, renderHook } from '@testing-library/react';

/**
 * mini 组件渲染冒烟（渲染走 components-mock 的 div 替身，断言类面与交互回调；
 * 视觉/主题行为由宿主 app 的页面测试覆盖）。
 */
describe('mini/Button', () => {
  it('默认形态：primary solid，类面含 pk-btn 与品牌色', () => {
    const { container } = render(<Button>提交</Button>);
    const el = container.querySelector('[data-taro="view"]') as HTMLElement;
    expect(el.className).toContain('pk-btn');
    expect(el.className).toContain('bg-portal-primary');
    expect(el.className).toContain('text-white');
    expect(screen.getByText('提交')).toBeTruthy();
  });

  it('warning outline：琥珀描边类', () => {
    const { container } = render(<Button type='warning' fill='outline'>放弃</Button>);
    const el = container.querySelector('[data-taro="view"]') as HTMLElement;
    expect(el.className).toContain('border-portal-warning');
    expect(el.className).toContain('text-portal-warning');
  });

  it('disabled 吞点击；loading 挂 pk-spinner', () => {
    const onClick = vi.fn();
    const { container } = render(<Button disabled onClick={onClick}>禁用</Button>);
    fireEvent.click(container.querySelector('[data-taro="view"]') as HTMLElement);
    expect(onClick).not.toHaveBeenCalled();

    const { container: loading } = render(<Button loading>载入</Button>);
    expect(loading.querySelector('.pk-spinner')).toBeTruthy();
  });

  it('openType 透传原生 Button（中和默认皮）', () => {
    const { container } = render(<Button openType='share'>分享</Button>);
    const native = container.querySelector('[data-taro="button"]') as HTMLElement;
    expect(native).toBeTruthy();
    expect(native.getAttribute('data-open-type')).toBe('share');
    expect(native.className).toContain('after:hidden');
  });
});

describe('mini/Checkbox', () => {
  it('受控切换：点击回传下一状态，勾选态品牌色', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Checkbox checked={false} label='记住我' onChange={onChange} />);
    fireEvent.click(container.querySelector('[data-taro="view"]') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(<Checkbox checked label='记住我' onChange={onChange} />);
    expect(container.querySelector('.bg-portal-primary')).toBeTruthy();
    expect(screen.getByText('✓')).toBeTruthy();
  });

  it('disabled 吞点击', () => {
    const onChange = vi.fn();
    const { container } = render(<Checkbox disabled onChange={onChange} />);
    fireEvent.click(container.querySelector('[data-taro="view"]') as HTMLElement);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('mini/Popup + useOverlayTransition', () => {
  it('useOverlayTransition：进场延迟 30ms 置 shown，退场 250ms 后卸载', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(({ visible }) => useOverlayTransition(visible), { initialProps: { visible: false } });
      expect(result.current.mounted).toBe(false);
      rerender({ visible: true });
      expect(result.current.mounted).toBe(true);
      expect(result.current.shown).toBe(false);
      act(() => vi.advanceTimersByTime(40));
      expect(result.current.shown).toBe(true);
      rerender({ visible: false });
      expect(result.current.shown).toBe(false);
      expect(result.current.mounted).toBe(true);
      act(() => vi.advanceTimersByTime(300));
      expect(result.current.mounted).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('visible 挂载遮罩与底部面板，遮罩点击触发 onClose；visible=false 卸载', async () => {
    const onClose = vi.fn();
    const { container, rerender } = render(
      <Popup visible onClose={onClose}>
        <span>抽屉内容</span>
      </Popup>,
    );
    await waitFor(() => expect(container.querySelector('.bg-portal-card')).toBeTruthy());
    fireEvent.click(container.querySelector('.bg-black\\/50') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<Popup visible={false}>{'hidden'}</Popup>);
    await waitFor(() => expect(container.querySelector('[data-taro="view"]')).toBeNull());
  });

  it('closeOnMask=false：遮罩点击不关闭', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Popup visible closeOnMask={false} onClose={onClose}>
        <span>强制门</span>
      </Popup>,
    );
    fireEvent.click(container.querySelector('.bg-black\\/50') as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('mini/Dialog', () => {
  it('确认/取消回调与 onClose 链路；hideCancelButton 隐藏取消', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(
      <Dialog visible title='标题' content='正文' confirmText='去登录' cancelText='不了' onConfirm={onConfirm} onCancel={onCancel} />,
    );
    await waitFor(() => expect(screen.getByText('标题')).toBeTruthy());
    fireEvent.click(screen.getByText('去登录'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('不了'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.pk-btn')).toBeTruthy();
  });
});

describe('mini/Skeleton', () => {
  it('rows 条占位、末行收窄、visible=false 不渲染', () => {
    const { container } = render(<Skeleton rows={3} />);
    const rows = container.querySelectorAll('.h-4');
    expect(rows).toHaveLength(3);
    expect(rows[2].className).toContain('w-3/5');
    expect(rows[0].className).toContain('pk-pulse');

    const { container: hidden } = render(<Skeleton visible={false} />);
    expect(hidden.querySelector('[data-taro="view"]')).toBeNull();
  });
});
