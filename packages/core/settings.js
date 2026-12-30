/**
 * Plugin settings, stored in the plugin's own SQLite database. The DSH 0.2.2
 * Web client does not yet render Config schemas automatically, so the plugin
 * owns a small settings form and exposes the same values to commands.
 */

export const DEFAULT_SETTINGS = Object.freeze({
  autoInject: true,
  autoUpdate: true,
  maxCards: 2,
  maxInjectChars: 2500,
  fallbackToMessages: true,
  includeSubagents: false,
  judgeMode: 'dsh',
  judgeBaseUrl: 'http://127.0.0.1:11434/v1',
  judgeModel: 'qwen2.5:7b',
  judgeTimeoutMs: 60000,
  judgeMaxTokens: 1200,
});

export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

const BOOLEAN_KEYS = new Set(['autoInject', 'autoUpdate', 'fallbackToMessages', 'includeSubagents']);
const INTEGER_RANGES = {
  maxCards: [1, 3],
  maxInjectChars: [400, 8000],
  judgeTimeoutMs: [5000, 300000],
  judgeMaxTokens: [100, 4000],
};

function validUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function validValue(key, value) {
  if (BOOLEAN_KEYS.has(key)) return typeof value === 'boolean';
  if (key in INTEGER_RANGES) {
    if (typeof value !== 'number' || !Number.isInteger(value)) return false;
    const [min, max] = INTEGER_RANGES[key];
    return value >= min && value <= max;
  }
  if (key === 'judgeMode') return value === 'local' || value === 'dsh';
  if (key === 'judgeBaseUrl') return typeof value === 'string' && validUrl(value);
  if (key === 'judgeModel') return typeof value === 'string' && value.trim() !== '';
  return false;
}

/** Merge defaults with a stored/seed value, dropping invalid fields. */
export function resolveSettings(...sources) {
  const out = { ...DEFAULT_SETTINGS };
  for (const source of sources) {
    if (!source || typeof source !== 'object') continue;
    for (const key of SETTING_KEYS) {
      if (key in source && validValue(key, source[key])) out[key] = source[key];
    }
  }
  return out;
}

/** Validate an explicit user patch and return the merged settings. */
export function applySettingsPatch(current, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('settings patch must be an object');
  const next = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (!SETTING_KEYS.includes(key)) throw new Error(`unknown setting: ${key}`);
    if (!validValue(key, value)) {
      const range = INTEGER_RANGES[key];
      const detail = range ? ` (integer ${range[0]}–${range[1]})` : key === 'judgeMode' ? ' (local|dsh)' : key === 'judgeBaseUrl' ? ' (http/https URL)' : '';
      throw new Error(`invalid value for ${key}${detail}`);
    }
    next[key] = value;
  }
  return next;
}

export class Settings {
  constructor(store, seed = {}) {
    this.store = store;
    this.seed = seed && typeof seed === 'object' ? seed : {};
  }

  get() {
    const saved = this.store.getSetting('plugin');
    return resolveSettings(this.seed, saved);
  }

  update(patch) {
    const next = applySettingsPatch(this.get(), patch);
    this.store.setSetting('plugin', next);
    return next;
  }
}
