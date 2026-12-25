import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '@topic-thread/core/store.js';
import { DEFAULT_SETTINGS, Settings, applySettingsPatch, resolveSettings } from '@topic-thread/core/settings.js';
import { tempDb } from './helpers.mjs';

test('settings: defaults, validation, and persistence', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    const settings = new Settings(store, { judgeMode: 'dsh' });
    const initial = settings.get();
    assert.equal(initial.judgeMode, 'dsh');
    assert.equal(DEFAULT_SETTINGS.judgeMode, 'dsh', 'public default must reuse the DSH environment model');
    assert.equal(initial.autoInject, true);
    assert.equal(initial.judgeBaseUrl, DEFAULT_SETTINGS.judgeBaseUrl);

    assert.throws(() => applySettingsPatch(initial, { maxCards: 9 }), /maxCards/);
    assert.throws(() => applySettingsPatch(initial, { judgeMode: 'cloud' }), /judgeMode/);
    assert.throws(() => applySettingsPatch(initial, { judgeBaseUrl: 'not-a-url' }), /judgeBaseUrl/);
    assert.throws(() => applySettingsPatch(initial, { unknown: true }), /unknown setting/);

    const saved = settings.update({ autoInject: false, maxCards: 3, judgeModel: 'local-model' });
    assert.equal(saved.autoInject, false);
    assert.equal(saved.maxCards, 3);
    const reloaded = new Settings(store, {}).get();
    assert.equal(reloaded.autoInject, false);
    assert.equal(reloaded.maxCards, 3);
    assert.equal(reloaded.judgeModel, 'local-model');
    assert.equal(resolveSettings({ autoInject: 'nope', maxCards: 99 }).autoInject, true);
  } finally {
    store.close();
    tmp.cleanup();
  }
});
