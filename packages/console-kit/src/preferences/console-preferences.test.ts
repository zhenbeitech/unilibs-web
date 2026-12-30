// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createConsolePreferences } from './console-preferences';
import { createDefaultSettings } from './schema';

const key = 'example:console:preferences';
function create(storageKey = key) {
  return createConsolePreferences({
    storageKey,
    defaults: createDefaultSettings('#1677ff'),
    shellModes: ['modern', 'classic'] as const,
    defaultShellMode: 'modern',
    allowedPackIds: ['classic', 'linear'],
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('console preferences', () => {
  it('uses the same complete document for storage, reload and portable JSON', () => {
    const a = create();
    expect(localStorage.length).toBe(0);
    a.setNavigation('classic', 'mixed');
    a.updateTheme((prev) => ({ ...prev, contentWidth: 'Fixed', scrollMode: 'page', grayMode: true, fixedHeader: true, colorPrimary: '#123456' }));
    a.updatePerMode((prev) => ({ ...prev, mixed: { collapse: true } }));
    const document = a.getSnapshot();
    expect(document.layout).toMatchObject({ shellMode: 'classic', navLayout: 'mixed', contentWidth: 'Fixed', perMode: { mixed: { collapse: true } } });
    expect(document.display.grayMode).toBe(true);
    expect(Object.isFrozen(document.layout.perMode.mixed)).toBe(true);
    expect(localStorage.length).toBe(1);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual(document);
    expect(create().getSnapshot()).toEqual(document);
    const b = create('other');
    expect(b.importJSON(JSON.stringify(document))).toBe(true);
    expect(b.getSnapshot()).toEqual(document);
    b.reset();
    expect(b.getSnapshot()).toEqual(create('empty').getSnapshot());
    expect(create().getSnapshot()).toEqual(document);
  });

  it('rejects an invalid or partial document without changing UI or persisted data', () => {
    const store = create();
    store.setNavigation('classic');
    const snapshot = store.getSnapshot();
    const saved = localStorage.getItem(key);
    for (const invalid of [
      null,
      [],
      { schemaVersion: 1, uiStyle: 'classic' },
      { ...snapshot, schemaVersion: 2 },
      { ...snapshot, unexpected: 1 },
      { ...snapshot, appearance: { ...snapshot.appearance, uiStyle: 'unregistered' } },
      { ...snapshot, appearance: { ...snapshot.appearance, colorPrimary: 'url(evil)' } },
      { ...snapshot, layout: { ...snapshot.layout, contentWidth: 'bad' } },
      { ...snapshot, layout: { ...snapshot.layout, shellMode: 'bad' } },
      { ...snapshot, layout: { ...snapshot.layout, perMode: { mixed: { collapse: 'false' } } } },
      { ...snapshot, display: { ...snapshot.display, grayMode: 1 } },
    ])
      expect(store.importJSON(JSON.stringify(invalid))).toBe(false);
    expect(store.importJSON('{')).toBe(false);
    expect(store.getSnapshot()).toBe(snapshot);
    expect(localStorage.getItem(key)).toBe(saved);
  });

  it('syncs the latest stored state without echoing events, handles removal and detaches', () => {
    const a = create();
    const b = create();
    const notify = vi.fn();
    const off = b.subscribe(notify);
    const write = vi.spyOn(Storage.prototype, 'setItem');
    a.setNavigation('classic', 'top');
    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));
    expect(notify).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect(notify).toHaveBeenCalledTimes(1);
    expect(b.getSnapshot()).toEqual(a.getSnapshot());
    expect(write).toHaveBeenCalledTimes(1);
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(b.getSnapshot().layout.shellMode).toBe('modern');
    off();
    a.setNavigation('classic');
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('merges a pending change from another tab before saving a local field', () => {
    const a = create();
    const b = create();
    a.setNavigation('classic');
    b.updateTheme((prev) => ({ ...prev, contentWidth: 'Fixed' }));
    expect(create().getSnapshot().layout).toMatchObject({ shellMode: 'classic', contentWidth: 'Fixed' });
  });

  it('falls back for corrupt JSON, protects newer versions and survives storage errors', () => {
    localStorage.setItem(key, '{');
    expect(create().getStatus()).toBe('invalid');
    localStorage.setItem(key, '{"schemaVersion":7}');
    const future = create();
    future.setNavigation('classic');
    expect(future.getStatus()).toBe('unsupported');
    expect(localStorage.getItem(key)).toBe('{"schemaVersion":7}');
    localStorage.clear();
    const blocked = create();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    blocked.setNavigation('classic');
    blocked.updateTheme((prev) => ({ ...prev, contentWidth: 'Fixed' }));
    expect(blocked.getStatus()).toBe('memory-only');
    expect(blocked.getSnapshot().layout).toMatchObject({ shellMode: 'classic', contentWidth: 'Fixed' });
    vi.restoreAllMocks();
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(create().getStatus()).toBe('memory-only');
  });
});
