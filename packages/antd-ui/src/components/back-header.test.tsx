import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BackHeader } from './back-header';

describe('BackHeader', () => {
  it('renders the legacy back header and invokes navigation', () => {
    const onBack = vi.fn();

    render(<BackHeader title='创建文章' onBack={onBack} />);

    expect(screen.getByText('返回')).toBeTruthy();
    expect(screen.getByText('/')).toBeTruthy();
    expect(screen.getByText('创建文章')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
