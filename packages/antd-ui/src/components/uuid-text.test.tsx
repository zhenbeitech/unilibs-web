import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { UuidText } from './uuid-text';

afterEach(() => {
  cleanup();
});

describe('UuidText', () => {
  it('空值且无兜底时显示 -', () => {
    render(<UuidText value={null} />);

    expect(screen.getByText('-')).toBeDefined();
  });

  it('超 12 字符取尾 8 位等宽短码', () => {
    render(<UuidText value="0192a8f5-6f4e-7abc-8def-a1b2c3d4e5f6" />);

    expect(screen.getByText('c3d4e5f6')).toBeDefined();
  });

  it('短标识（≤12 字符）原样展示', () => {
    render(<UuidText value="abc123" />);

    expect(screen.getByText('abc123')).toBeDefined();
  });

  it('value 为空时回退 fallbackId', () => {
    render(<UuidText value={null} fallbackId={42} />);

    expect(screen.getByText('42')).toBeDefined();
  });

  it('渲染复制图标（copyable 完整值）', () => {
    render(<UuidText value="0192a8f5-6f4e-7abc-8def-a1b2c3d4e5f6" />);

    expect(document.querySelector('.ant-typography-copy')).not.toBeNull();
  });
});
