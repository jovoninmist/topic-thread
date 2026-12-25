import test from 'node:test';
import assert from 'node:assert/strict';

test('client: registers sidebar, main page, and plugin row config', async () => {
  let captured = null;
  globalThis.window = {
    __ModuleLoader__: {
      load(definition) { captured = definition; },
    },
  };
  await import('../client.js');
  assert.ok(captured);
  assert.equal(captured.id, 'dsh-topic-threads');

  const fakeReact = {
    createElement: (...args) => ({ type: args[0], props: args[1], children: args.slice(2) }),
  };
  const mod = captured.factory((name) => {
    if (name === 'react') return fakeReact;
    throw new Error(`unexpected require: ${name}`);
  });
  assert.deepEqual(mod.inject, ['slots', 'locale']);

  const registrations = [];
  let registeredNamespace = null;
  const fakeT = (key) => key;
  const ctx = {
    effect(fn) { return fn(); },
    locale: {
      register(namespace) { registeredNamespace = namespace; return () => {}; },
      bind() { return fakeT; },
    },
    slots: {
      inject(_owner, callback) { return callback(); },
      register(spec, component) { registrations.push({ spec, component }); return () => {}; },
    },
  };
  mod.apply(ctx);
  assert.equal(registeredNamespace, 'topicThreads');
  assert.equal(registrations.length, 3);

  const sidebar = registrations.find(r => r.spec.name === 'sidebar.panellist');
  const main = registrations.find(r => r.spec.name === 'main');
  const rowConfig = registrations.find(r => r.spec.name === 'plugins.row.config');
  assert.ok(sidebar);
  assert.ok(main);
  assert.ok(rowConfig);
  assert.equal(sidebar.spec.id, 'topic-threads');
  assert.equal(main.spec.key, 'topic-threads');
  assert.equal(rowConfig.spec.key, 'dsh-topic-threads#topic-threads');
  assert.equal(rowConfig.component({ view: 'summary' }), 'summaryShort');

  const icon = sidebar.component({ size: 18, active: true });
  assert.equal(icon.type, 'svg');
});
