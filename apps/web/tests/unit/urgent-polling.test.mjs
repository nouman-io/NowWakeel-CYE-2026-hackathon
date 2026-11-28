import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../../src/features/emergency/polling.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { startUrgentPolling, urgentConnectionEvent, publishUrgentConnection } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('live polling reduces requests, resumes fallback on failure, skips hidden/offline tabs and cleans up', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const browser = new EventTarget();
  const tab = { visibilityState: 'visible', online: true };
  let calls = 0;
  const stop = startUrgentPolling(() => calls++, {
    target: browser, canRefresh: () => tab.visibilityState === 'visible' && tab.online,
  });
  t.mock.timers.tick(12000);
  assert.equal(calls, 4, 'disconnected fallback checks every three seconds');
  const connection = connected => browser.dispatchEvent(new CustomEvent(urgentConnectionEvent, { detail: connected }));
  connection(true);
  calls = 0;
  t.mock.timers.tick(12000);
  assert.equal(calls, 1, 'connected backup uses 75% fewer timed requests');
  connection(false);
  calls = 0;
  t.mock.timers.tick(3000);
  assert.equal(calls, 1, 'failure restores fast polling');
  tab.visibilityState = 'hidden';
  t.mock.timers.tick(12000);
  assert.equal(calls, 1);
  tab.visibilityState = 'visible';
  tab.online = false;
  t.mock.timers.tick(12000);
  assert.equal(calls, 1);
  tab.online = true;
  stop();
  connection(true);
  t.mock.timers.tick(30000);
  assert.equal(calls, 1, 'unmounted screens stop polling');
});

for (const [screen, fallbackMs, connectedMs] of [
  ['case workspace and tracking', 12000, 30000],
  ['live chat', 6000, 20000],
]) {
  test(`${screen} keeps its fallback cadence and reduces connected polling`, t => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const target = new EventTarget();
    let calls = 0;
    const stop = startUrgentPolling(() => calls++, { target, fallbackMs, connectedMs, canRefresh: () => true });
    t.mock.timers.tick(fallbackMs);
    assert.equal(calls, 1);
    target.dispatchEvent(new CustomEvent(urgentConnectionEvent, { detail: true }));
    t.mock.timers.tick(connectedMs - 1);
    assert.equal(calls, 1);
    t.mock.timers.tick(1);
    assert.equal(calls, 2);
    target.dispatchEvent(new CustomEvent(urgentConnectionEvent, { detail: false }));
    t.mock.timers.tick(fallbackMs);
    assert.equal(calls, 3);
    stop();
  });
}

test('client panels mounted after the connection is ready use the connected cadence', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const target = new EventTarget();
  publishUrgentConnection(true, target);
  let calls = 0;
  const stop = startUrgentPolling(() => calls++, { target, canRefresh: () => true });
  t.mock.timers.tick(3000);
  assert.equal(calls, 0);
  t.mock.timers.tick(9000);
  assert.equal(calls, 1);
  publishUrgentConnection(false, target);
  t.mock.timers.tick(3000);
  assert.equal(calls, 2);
  stop();
});
