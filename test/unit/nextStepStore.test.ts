import * as assert from 'node:assert';
import { validatePayload } from '../../src/ingest/payloadValidator';
import { NextStepStore } from '../../src/state/nextStepStore';
import { createFakeMemento } from '../helpers/fakeContext';
import { readFixture } from '../helpers/workspaceHarness';

suite('nextStepStore', () => {
  test('ingests payloads and persists status transitions', async () => {
    const store = new NextStepStore(createFakeMemento());
    const payload = validatePayload(JSON.parse(await readFixture('valid-payload.json')) as unknown);

    const result = await store.ingest(payload, {
      sourceMode: 'sidecar-file',
      sourcePath: '.next-step-spawner/latest.json'
    });

    assert.equal(result.upserted, 1);
    assert.equal(store.list().length, 1);

    await store.updateStatus('wire-rider-auth', 'launched', { incrementLaunch: true });
    await store.updateStatus('wire-rider-auth', 'completed');

    const step = store.getById('wire-rider-auth');
    assert.ok(step);
    assert.equal(step?.status, 'completed');
    assert.equal(step?.launchCount, 1);
  });

  test('resets failed steps to pending when content changes on reingest', async () => {
    const store = new NextStepStore(createFakeMemento());
    const payload = validatePayload(JSON.parse(await readFixture('valid-payload.json')) as unknown);

    await store.ingest(payload, {
      sourceMode: 'sidecar-file',
      sourcePath: '.next-step-spawner/latest.json'
    });
    await store.updateStatus('wire-rider-auth', 'failed', { error: 'boom' });

    const changedPayload = {
      ...payload,
      steps: payload.steps.map((step) => ({
        ...step,
        prompt: `${step.prompt} Include retry-safe validation.`
      }))
    };

    await store.ingest(changedPayload, {
      sourceMode: 'sidecar-file',
      sourcePath: '.next-step-spawner/latest.json'
    });

    assert.equal(store.getById('wire-rider-auth')?.status, 'pending');
  });
});