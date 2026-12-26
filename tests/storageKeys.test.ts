import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  REPORTM_STORAGE_KEYS,
  migrateLegacyStorageKeys,
} from '../src/utils/storageKeys.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
}

describe('storageKeys migration', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  let mockStorage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    mockStorage = createMemoryStorage();
    (globalThis as { window?: unknown }).window = { localStorage: mockStorage };
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('migrates legacy prefixes to canonical reportm_* keys and removes old keys', () => {
    mockStorage.setItem('atelier_slide_markdown', '# Legacy Deck');
    mockStorage.setItem('slideos_ui_font_scale', '1.1');
    mockStorage.setItem('report_m_active_deck_id_v1', 'deck-1');

    migrateLegacyStorageKeys();

    assert.equal(mockStorage.getItem(REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN), '# Legacy Deck');
    assert.equal(mockStorage.getItem(REPORTM_STORAGE_KEYS.UI_FONT_SCALE), '1.1');
    assert.equal(mockStorage.getItem(REPORTM_STORAGE_KEYS.ACTIVE_DECK_ID), 'deck-1');
    assert.equal(mockStorage.getItem('atelier_slide_markdown'), null);
    assert.equal(mockStorage.getItem('slideos_ui_font_scale'), null);
    assert.equal(mockStorage.getItem('report_m_active_deck_id_v1'), null);
  });

  it('preserves existing canonical values and is idempotent across repeated runs', () => {
    mockStorage.setItem(REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN, '# Newer Canonical');
    mockStorage.setItem('atelier_slide_markdown', '# Older Legacy');
    mockStorage.setItem('retro_slide_markdown', '# Oldest Legacy');

    migrateLegacyStorageKeys();
    migrateLegacyStorageKeys();

    assert.equal(mockStorage.getItem(REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN), '# Newer Canonical');
    assert.equal(mockStorage.getItem('atelier_slide_markdown'), null);
    assert.equal(mockStorage.getItem('retro_slide_markdown'), null);
  });

  it('uses reportm_ prefix for all canonical keys', () => {
    for (const key of Object.values(REPORTM_STORAGE_KEYS)) {
      assert.match(key, /^reportm_/);
    }
  });
});
