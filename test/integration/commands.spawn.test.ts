import * as assert from 'node:assert';
import * as vscode from 'vscode';
import { validatePayload } from '../../src/ingest/payloadValidator';
import { LaunchController } from '../../src/launch/launchController';
import { NextStepStore } from '../../src/state/nextStepStore';
import { NextStepOutputChannel } from '../../src/ui/outputChannel';
import { createFakeExtensionContext, createFakeMemento } from '../helpers/fakeContext';
import { readFixture } from '../helpers/workspaceHarness';

suite('spawn command integration', () => {
  test('spawns a step and records repeat-cycle iterations', async () => {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    const previousAdapter = vscode.workspace.getConfiguration('nextStepSpawner', workspaceFolder?.uri).get('launch.adapter');
    const previousIterations = vscode.workspace
      .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
      .get('repeatCycle.maxIterations');

    await vscode.workspace
      .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
      .update('launch.adapter', 'promptFile', vscode.ConfigurationTarget.Workspace);
    await vscode.workspace
      .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
      .update('repeatCycle.maxIterations', 2, vscode.ConfigurationTarget.Workspace);

    try {
      const context = await createFakeExtensionContext();
      const store = new NextStepStore(createFakeMemento());
      const payload = validatePayload(JSON.parse(await readFixture('valid-payload.json')) as unknown);
      await store.ingest(payload, {
        sourceMode: 'sidecar-file',
        sourcePath: '.next-step-spawner/latest.json'
      });

      const controller = new LaunchController(context, workspaceFolder, store, new NextStepOutputChannel(false));
      const step = await controller.spawnById('wire-rider-auth');

      assert.ok(step);
      assert.equal(step?.launchCount, 1);
      assert.equal(step?.iterationCount, 2);
      assert.equal(step?.status, 'launched');
    } finally {
      await vscode.workspace
        .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
        .update('launch.adapter', previousAdapter, vscode.ConfigurationTarget.Workspace);
      await vscode.workspace
        .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
        .update('repeatCycle.maxIterations', previousIterations, vscode.ConfigurationTarget.Workspace);
    }
  });
});