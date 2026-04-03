import * as assert from 'node:assert';
import * as vscode from 'vscode';
import type { NextStepExtensionApi } from '../../src/extension';
import { readFixture, writeSampleWorkspaceFile } from '../helpers/workspaceHarness';

suite('next-step workflow', () => {
  test('refreshes, preserves prior good state on invalid payload, and spawns from commands', async () => {
    const extension = vscode.extensions.getExtension<NextStepExtensionApi>('local.next-step-spawner');
    assert.ok(extension);
    const api = await extension!.activate();
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];

    await vscode.workspace
      .getConfiguration('nextStepSpawner', workspaceFolder?.uri)
      .update('launch.adapter', 'promptFile', vscode.ConfigurationTarget.Workspace);

    await writeSampleWorkspaceFile('.next-step-spawner/latest.json', await readFixture('valid-payload.json'));
    await vscode.commands.executeCommand('nextStepSpawner.refresh');

    assert.ok(api.store.getById('wire-rider-auth'));

    await writeSampleWorkspaceFile('.next-step-spawner/latest.json', await readFixture('invalid-payload-missing-agent.json'));
    await vscode.commands.executeCommand('nextStepSpawner.refresh');

    assert.ok(api.store.getById('wire-rider-auth'));

    await vscode.commands.executeCommand('nextStepSpawner.spawnById', 'wire-rider-auth');
    assert.equal(api.store.getById('wire-rider-auth')?.launchCount, 1);
  });
});