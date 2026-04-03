import * as assert from 'node:assert';
import { validatePayload } from '../../src/ingest/payloadValidator';
import { NextStepStore } from '../../src/state/nextStepStore';
import { NextStepsTreeProvider } from '../../src/ui/nextStepsTreeProvider';
import { createFakeMemento } from '../helpers/fakeContext';
import { readFixture } from '../helpers/workspaceHarness';

suite('tree view', () => {
  test('shows stored next steps', async () => {
    const store = new NextStepStore(createFakeMemento());
    const provider = new NextStepsTreeProvider(store);
    const payload = validatePayload(JSON.parse(await readFixture('valid-payload.json')) as unknown);

    await store.ingest(payload, {
      sourceMode: 'sidecar-file',
      sourcePath: '.next-step-spawner/latest.json'
    });

    const children = provider.getChildren();
    assert.equal(children.length, 1);
    assert.equal(children[0].label, 'Wire rider app to auth endpoints');
    provider.dispose();
  });
});