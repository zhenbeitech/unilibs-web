import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { EmptyState, SectionHeader, StatusTag } from './src';

vi.mock('@tarojs/components', () => ({ View: 'div', Text: 'span' }));
vi.mock('@nutui/nutui-react-taro', () => ({
  Button: 'button',
  Empty: ({ description }: { description: string }) => <div>{description}</div>,
}));

it('displays a host status and delegates the empty-state action', () => {
  const refresh = vi.fn();
  render(
    <>
      <SectionHeader title='Overview' extra={<StatusTag tone='success' text='Ready' />} />
      <EmptyState title='List' description='No results' action={{ text: 'Retry', onClick: refresh }} />
    </>,
  );
  expect(screen.getByText('Ready')).toBeTruthy();
  expect(screen.getByText('List · No results')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(refresh).toHaveBeenCalledTimes(1);
});
