import { afterEach, expect, it, vi } from 'vitest';
import { createPersistStore, createThemeSystem } from './index';

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

it('persists a browser store without installing a Taro runtime', () => {
  vi.useFakeTimers();
  const options = { key: 'basket', version: 1, initial: { count: 0 } };
  const first = createPersistStore(options);
  first.setState({ count: 2 });
  vi.advanceTimersByTime(150);
  expect(createPersistStore(options).getState()).toEqual({ count: 2 });
});

it('keeps theme choices and tokens independent of the renderer', () => {
  const read = vi.fn(() => ({ version: 1, state: { key: 'removed' } }));
  const theme = createThemeSystem({
    keys: ['day', 'night'] as const,
    defaultKey: 'day',
    tokens: { day: { paper: 'white' }, night: { paper: 'black' } },
    storageKey: 'theme',
    storage: { read, write: vi.fn() },
    version: 1,
  });
  expect(read).toHaveBeenCalledWith('theme');
  expect(theme.activeThemeKey()).toBe('day');
  theme.setTheme('night');
  expect(theme.activeThemeTokens().paper).toBe('black');
});
