import * as assert from 'node:assert';
import { buildLaunchPrompt } from '../../src/launch/promptBuilder';
import { validatePayload } from '../../src/ingest/payloadValidator';
import { readFixture } from '../helpers/workspaceHarness';

suite('promptBuilder', () => {
  test('builds a prompt with llm metadata and repository instructions', async () => {
    const payload = validatePayload(JSON.parse(await readFixture('valid-payload.json')) as unknown);
    const step = {
      ...payload.steps[0],
      key: payload.steps[0].id,
      version: payload.version,
      sourceSessionId: payload.sourceSessionId,
      sourceAgent: payload.sourceAgent,
      generatedAt: payload.generatedAt,
      sourceMode: 'sidecar-file' as const,
      sourcePath: '.next-step-spawner/latest.json',
      status: 'pending' as const,
      launchCount: 0,
      iterationCount: 0,
      createdAt: payload.generatedAt,
      updatedAt: payload.generatedAt,
      repeatHistory: [],
      contentHash: 'hash'
    };

    const prompt = buildLaunchPrompt(step, {
      vendor: 'copilot',
      family: 'gpt-5.4',
      model: 'GPT-5.4'
    });

    assert.match(prompt, /GPT-5.4/);
    assert.match(prompt, /Repository instructions/);
    assert.match(prompt, /plans\/auth-plan.md/);
  });
});