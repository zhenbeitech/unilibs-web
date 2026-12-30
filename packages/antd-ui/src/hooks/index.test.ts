import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useAsync,
  useBoolean,
  useDebounce,
  usePrevious,
  useThrottle,
  useToggle,
} from './index';

describe('useBoolean', () => {
  it('returns initial value and updates via helpers', () => {
    const { result } = renderHook(() => useBoolean(true));

    expect(result.current.value).toBe(true);

    act(() => {
      result.current.setFalse();
    });
    expect(result.current.value).toBe(false);

    act(() => {
      result.current.setTrue();
    });
    expect(result.current.value).toBe(true);

    act(() => {
      result.current.toggle();
    });
    expect(result.current.value).toBe(false);

    act(() => {
      result.current.setValue(true);
    });
    expect(result.current.value).toBe(true);
  });
});

describe('useToggle', () => {
  it('toggles between two values', () => {
    const { result } = renderHook(() => useToggle('on', 'off'));

    expect(result.current[0]).toBe('on');

    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe('off');

    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe('on');
  });

  it('cycles through multiple values and setValue respects matches only', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { result } = renderHook(() => useToggle('small', 'medium', 'large'));

    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe('medium');

    act(() => {
      result.current[1]();
    });
    expect(result.current[0]).toBe('large');

    act(() => {
      result.current[2]('small');
    });
    expect(result.current[0]).toBe('small');

    act(() => {
      result.current[2]('x-small' as 'small');
    });
    expect(result.current[0]).toBe('small');
    expect(warnSpy).toHaveBeenCalledTimes(1);

    warnSpy.mockRestore();
  });
});

describe('usePrevious', () => {
  it('returns undefined on first render and previous value after update', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) => usePrevious(value),
      {
        initialProps: { value: 1 },
      }
    );

    expect(result.current).toBeUndefined();

    rerender({ value: 2 });
    expect(result.current).toBe(1);

    rerender({ value: 3 });
    expect(result.current).toBe(2);
  });
});

describe('useDebounce', () => {
  it('delays execution and only runs the latest call', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebounce(callback, 100));

    act(() => {
      result.current('first');
      result.current('second');
    });

    expect(callback).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(callback).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('second');

    unmount();
    vi.useRealTimers();
  });

  it('runs immediately when immediate is true', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useDebounce(callback, 100, true));

    act(() => {
      result.current('first');
    });

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('first');

    act(() => {
      result.current('second');
      vi.advanceTimersByTime(100);
    });

    expect(callback).toHaveBeenCalledTimes(1);

    unmount();
    vi.useRealTimers();
  });
});

describe('useThrottle', () => {
  it('limits calls within the throttle window and runs again after the window', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useThrottle(callback, 100));

    act(() => {
      result.current('first');
      result.current('second');
    });

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenLastCalledWith('first');

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenLastCalledWith('second');

    act(() => {
      result.current('third');
    });

    expect(callback).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(callback).toHaveBeenCalledTimes(3);
    expect(callback).toHaveBeenLastCalledWith('third');

    unmount();
    vi.useRealTimers();
  });

  it('runs immediately on the first call when immediate is true', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useThrottle(callback, 100, true));

    act(() => {
      result.current('first');
    });

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenLastCalledWith('first');

    act(() => {
      result.current('second');
      vi.advanceTimersByTime(100);
    });

    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenLastCalledWith('second');

    unmount();
    vi.useRealTimers();
  });
});

describe('useAsync', () => {
  it('tracks success state and supports reset', async () => {
    const asyncFunction = vi.fn().mockResolvedValue('done');
    const { result } = renderHook(() => useAsync(asyncFunction));

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.execute();
    });

    expect(asyncFunction).toHaveBeenCalledTimes(1);
    expect(result.current.data).toBe('done');
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.reset();
    });

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('tracks failure state', async () => {
    const error = new Error('failed');
    const asyncFunction = vi.fn().mockRejectedValue(error);
    const { result } = renderHook(() => useAsync(asyncFunction));

    await act(async () => {
      await result.current.execute();
    });

    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(error);
  });

  it('executes immediately when immediate is true', async () => {
    const asyncFunction = vi.fn().mockResolvedValue('ready');
    const { result } = renderHook(() => useAsync(asyncFunction, true));

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await Promise.resolve();
    });

    expect(asyncFunction).toHaveBeenCalledTimes(1);
    expect(result.current.data).toBe('ready');
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });
});
