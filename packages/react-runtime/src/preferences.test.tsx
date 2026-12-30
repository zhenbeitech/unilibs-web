import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import * as runtime from './index';

it('reads and subscribes to a host store without a UI framework, moving the subscription on account change', () => {
  expect(runtime.usePreferences).toBeTypeOf('function');
  function createStore(initial: string) {
    const listeners = new Set<() => void>();
    let value = initial;
    return {
      listeners,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      getSnapshot: () => value,
      getServerSnapshot: () => initial,
      set(next: string) {
        value = next;
        listeners.forEach((notify) => notify());
      },
    };
  }
  const a = createStore('first');
  const b = createStore('second');
  const { result, rerender, unmount } = renderHook((store) => runtime.usePreferences(store), { initialProps: a });
  act(() => a.set('updated'));
  expect(result.current).toBe('updated');
  rerender(b);
  expect(result.current).toBe('second');
  expect(a.listeners.size).toBe(0);
  unmount();
  expect(b.listeners.size).toBe(0);
});
