// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AiResultCard } from './result-card';
import type { AiStreamStatus } from './provider';

function fakeStream(over: Partial<{ status: AiStreamStatus; text: string; error: string | null }>) {
  return { status: 'done' as AiStreamStatus, text: '', error: null, start: vi.fn(), abort: vi.fn(), reset: vi.fn(), ...over };
}

describe('AiResultCard', () => {
  it('错误态显示错误信息与重试按钮', () => {
    const onRetry = vi.fn();
    render(<AiResultCard action={{ id: 'polish', label: '润色', scope: 'FIELD', revise: true }}
      originalText='原文' stream={fakeStream({ status: 'error', error: '模型超时' })} canApply onApply={vi.fn()} onRetry={onRetry} onClose={vi.fn()} />);
    expect(screen.getByText(/模型超时/)).toBeTruthy();
    // antd 对两字中文按钮自动插入空格（重 试），用容忍空格的正则匹配可访问名
    fireEvent.click(screen.getByRole('button', { name: /重\s*试/ }));
    expect(onRetry).toHaveBeenCalledWith(null);
  });

  it('revise 动作完成态渲染 diff：新增词绿标、删除词删除线', () => {
    render(<AiResultCard action={{ id: 'polish', label: '润色', scope: 'FIELD', revise: true }}
      originalText='今天 讨论' stream={fakeStream({ text: '今天 复盘' })} canApply onApply={vi.fn()} onRetry={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('复盘')).toBeTruthy();
    expect(screen.getByText('讨论')).toBeTruthy();
  });

  it('结果与原文一致显示无需修改', () => {
    render(<AiResultCard action={{ id: 'polish', label: '润色', scope: 'FIELD', revise: true }}
      originalText='一致' stream={fakeStream({ text: '一致' })} canApply onApply={vi.fn()} onRetry={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/无需修改/)).toBeTruthy();
  });

  it('tone 动作渲染 chips 并点击回调 tone', () => {
    const onRetry = vi.fn();
    render(<AiResultCard action={{ id: 'tone', label: '改语气', scope: 'FIELD', revise: true, tones: ['正式', '轻松'] }}
      originalText='原文' stream={fakeStream({ text: '结果' })} canApply onApply={vi.fn()} onRetry={onRetry} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /轻\s*松/ }));
    expect(onRetry).toHaveBeenCalledWith('轻松');
  });

  it('canApply=false 不渲染替换/插入', () => {
    render(<AiResultCard action={{ id: 'explain', label: '解释', scope: 'SELECTION' }}
      originalText={null} stream={fakeStream({ text: '解释内容' })} canApply={false} onApply={vi.fn()} onRetry={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /替\s*换/ })).toBeNull();
  });

  it('点击 tone chip 乐观高亮为 primary 并回调', () => {
    const onRetry = vi.fn();
    render(<AiResultCard action={{ id: 'tone', label: '改语气', scope: 'FIELD', revise: true, tones: ['正式', '轻松'] }}
      originalText='原文' stream={fakeStream({ text: '结果' })} canApply onApply={vi.fn()} onRetry={onRetry} onClose={vi.fn()} />);
    const chip = screen.getByRole('button', { name: /轻\s*松/ });
    expect(chip.classList.contains('ant-btn-primary')).toBe(false); // 初始为 default
    fireEvent.click(chip);
    // 乐观更新：不等流返回，点击后立即变 primary
    expect(chip.classList.contains('ant-btn-primary')).toBe(true);
    expect(onRetry).toHaveBeenCalledWith('轻松');
  });
});
