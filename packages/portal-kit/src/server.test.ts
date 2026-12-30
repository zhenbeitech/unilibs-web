// @vitest-environment node
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createPersistStore, useStore } from './index';

it('uses the initial server snapshot even when local preferences are available', () => {
  const store = createPersistStore({
    key: 'appearance',
    version: 1,
    initial: { mode: 'day' },
    storage: { read: () => ({ version: 1, state: { mode: 'night' } }), write: () => {} },
  });
  function Appearance() {
    return createElement('span', null, useStore(store, (state) => state.mode));
  }
  expect(renderToString(createElement(Appearance))).toBe('<span>day</span>');
  expect(store.getState().mode).toBe('night');
});
