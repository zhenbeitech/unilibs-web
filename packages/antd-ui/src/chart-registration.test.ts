import { expect, it, vi } from 'vitest';

const register = vi.hoisted(() => vi.fn());
vi.mock('echarts', () => ({ registerTheme: register, init: vi.fn() }));

it('loading UI controls leaves the chart registry untouched until a host opts in', async () => {
  const ui = await import('./index');
  expect(register).not.toHaveBeenCalled();
  ui.registerAiryEchartsTheme();
  expect(register).toHaveBeenCalledWith('unilibs-airy', ui.AIRY_ECHARTS_THEME);
});
