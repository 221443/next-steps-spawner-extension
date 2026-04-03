import * as assert from 'node:assert';
import { validatePayload } from '../../src/ingest/payloadValidator';
import { readFixture } from '../helpers/workspaceHarness';

suite('payloadValidator', () => {
  test('accepts a valid payload fixture', async () => {
    const payload = JSON.parse(await readFixture('valid-payload.json')) as unknown;
    const validated = validatePayload(payload);

    assert.equal(validated.version, 1);
    assert.equal(validated.steps.length, 1);
    assert.equal(validated.steps[0].repeatHint, 'max:2');
  });

  test('rejects an invalid payload fixture', async () => {
    const payload = JSON.parse(await readFixture('invalid-payload-missing-agent.json')) as unknown;

    assert.throws(() => validatePayload(payload), /agent/i);
  });
});