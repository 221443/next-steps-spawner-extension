import * as vscode from 'vscode';
import { readSettings } from './config/settings';
import { createCompleteStepCommand } from './commands/completeStep';
import { createDismissStepCommand } from './commands/dismissStep';
import { createInspectStepCommand } from './commands/inspectStep';
import { createRefreshNextStepsCommand } from './commands/refreshNextSteps';
import { createSpawnSelectedStepCommand } from './commands/spawnSelectedStep';
import { IngestController } from './ingest/ingestController';
import { LaunchController } from './launch/launchController';
import { NextStepStore } from './state/nextStepStore';
import { NextStepOutputChannel } from './ui/outputChannel';
import { NextStepsTreeProvider } from './ui/nextStepsTreeProvider';
import { NextStepStatusBar } from './ui/statusBar';

export interface NextStepExtensionApi {
  store: NextStepStore;
  ingestController: IngestController;
  launchController: LaunchController;
  treeProvider: NextStepsTreeProvider;
}

async function pickStep(store: NextStepStore, launchController: LaunchController): Promise<void> {
  const picks = store.list().map((step) => ({
    label: step.title,
    description: `${step.status} | ${step.agent}`,
    detail: step.prompt.slice(0, 140),
    stepId: step.id
  }));

  if (picks.length === 0) {
    void vscode.window.showInformationMessage('No next steps are currently available.');
    return;
  }

  const selected = await vscode.window.showQuickPick(picks, {
    title: 'Next Steps',
    placeHolder: 'Select a step to spawn into a fresh chat session'
  });

  if (!selected) {
    return;
  }

  await launchController.spawnById(selected.stepId);
}

export async function activate(context: vscode.ExtensionContext): Promise<NextStepExtensionApi> {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  const settings = readSettings(workspaceFolder);
  const output = new NextStepOutputChannel(settings.debug.enableOutputChannel);
  const store = new NextStepStore(context.workspaceState);
  const ingestController = new IngestController(workspaceFolder, store, output);
  const treeProvider = new NextStepsTreeProvider(store);
  const statusBar = new NextStepStatusBar(store);
  const launchController = new LaunchController(context, workspaceFolder, store, output);

  context.subscriptions.push(output, ingestController, treeProvider, statusBar);
  context.subscriptions.push(vscode.window.registerTreeDataProvider('nextStepSpawner.nextStepsView', treeProvider));
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.refresh', createRefreshNextStepsCommand(ingestController)));
  context.subscriptions.push(
    vscode.commands.registerCommand('nextStepSpawner.spawnSelected', createSpawnSelectedStepCommand(launchController))
  );
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.spawnById', createSpawnSelectedStepCommand(launchController)));
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.complete', createCompleteStepCommand(store)));
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.dismiss', createDismissStepCommand(store)));
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.inspect', createInspectStepCommand(store)));
  context.subscriptions.push(
    vscode.commands.registerCommand('nextStepSpawner.clearCompleted', async () => {
      const removed = await store.clearCompleted();
      void vscode.window.showInformationMessage(`Cleared ${removed} completed next step(s).`);
    })
  );
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.openOutput', () => output.show()));
  context.subscriptions.push(vscode.commands.registerCommand('nextStepSpawner.pickStep', () => pickStep(store, launchController)));

  await ingestController.initialize(context);
  await ingestController.refresh(false);

  return {
    store,
    ingestController,
    launchController,
    treeProvider
  };
}

export function deactivate(): void {
  return;
}