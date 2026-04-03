import * as assert from 'node:assert';
import { extractNextStepsJsonBlock, parseTranscriptPayload } from '../../src/ingest/transcriptParser';
import { readFixture } from '../helpers/workspaceHarness';

suite('transcriptParser', () => {
  test('extracts and parses the fenced json block', async () => {
    const transcript = await readFixture('transcript-with-json-block.md');
    const block = extractNextStepsJsonBlock(transcript);
    const payload = parseTranscriptPayload(transcript) as { steps: Array<{ id: string }> };

    assert.ok(block.includes('wire-rider-auth'));
    assert.equal(payload.steps[0].id, 'wire-rider-auth');
  });

  test('fails when the fenced block is missing', async () => {
    const transcript = await readFixture('transcript-without-json-block.md');

    assert.throws(() => extractNextStepsJsonBlock(transcript), /does not contain/i);
  });
});