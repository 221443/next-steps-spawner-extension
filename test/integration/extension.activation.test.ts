import * as assert from 'node:assert';
import * as vscode from 'vscode';
import type { NextStepExtensionApi } from '../../src/extension';

suite('extension activation', () => {
  test('registers the expected commands', async () => {
    const extension = vscode.extensions.getExtension<NextStepExtensionApi>('local.next-step-spawner');
    assert.ok(extension);

    const api = await extension!.activate();
    assert.ok(api.store);

    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes('nextStepSpawner.refresh'));
    assert.ok(commands.includes('nextStepSpawner.spawnSelected'));
    assert.ok(commands.includes('nextStepSpawner.inspect'));
  });
});