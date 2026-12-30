import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

import { EchartsChart } from './echarts-chart';

/** echarts 本体依赖 canvas，jsdom 环境整体 mock（只断言组件与其交互的契约面） */
const setOption = vi.fn();
const dispose = vi.fn();

vi.mock('echarts', () => ({
  init: vi.fn(() => ({ setOption, dispose, resize: vi.fn() })),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('EchartsChart', () => {
  it('挂载即 setOption：注入文字色 textStyle 且 option 展开可覆盖', () => {
    render(<EchartsChart option={{ series: [] } as never} />);

    expect(setOption).toHaveBeenCalledTimes(1);

    const [merged, opts] = setOption.mock.calls[0];

    expect(merged.textStyle).toBeDefined();
    expect(merged.series).toEqual([]);
    expect(opts).toEqual({ notMerge: true });
  });

  it('option 引用变化重设，notMerge=false 走增量合并', () => {
    const first = { series: [{ type: 'bar' }] } as never;
    const second = { series: [{ type: 'line' }] } as never;

    const { rerender } = render(<EchartsChart option={first} notMerge={false} />);

    rerender(<EchartsChart option={second} notMerge={false} />);

    expect(setOption).toHaveBeenCalledTimes(2);
    expect(setOption.mock.calls[1][1]).toEqual({ notMerge: false });
  });

  it('卸载 dispose 防实例泄漏', () => {
    const { unmount } = render(<EchartsChart option={{} as never} />);

    unmount();

    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
