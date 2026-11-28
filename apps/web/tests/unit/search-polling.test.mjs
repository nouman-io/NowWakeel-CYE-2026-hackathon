import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../../src/features/emergency/search-polling.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { startSearchPolling } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('slow lawyer searches never overlap, and cleanup aborts the old search', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const target = new EventTarget();
  let calls = 0;
  let signal;
  let complete;
  const stop = startSearchPolling(s => {
    calls++;
    signal = s;
    return new Promise(resolve => { complete = resolve; });
  }, { target, canSearch: () => true });
  t.mock.timers.tick(249);
  assert.equal(calls, 0);
  t.mock.timers.tick(1);
  assert.equal(calls, 1);
  t.mock.timers.tick(20000);
  target.dispatchEvent(new Event('online'));
  assert.equal(calls, 1);
  complete();
  await Promise.resolve();
  t.mock.timers.tick(5000);
  assert.equal(calls, 2);
  stop();
  assert.equal(signal.aborted, true);
  complete();
  await Promise.resolve();
  t.mock.timers.tick(20000);
  assert.equal(calls, 2);
});

test('changing search filters before debounce cancels obsolete work', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let calls = 0;
  const options = { target: new EventTarget(), canSearch: () => true };
  const stop = startSearchPolling(async () => { calls++; }, options);
  stop();
  t.mock.timers.tick(1000);
  assert.equal(calls, 0);
});
