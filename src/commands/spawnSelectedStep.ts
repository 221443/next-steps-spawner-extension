import * as vscode from 'vscode';
import { LaunchController } from '../launch/launchController';
import { NextStepTreeItem } from '../ui/nextStepsTreeProvider';

export function createSpawnSelectedStepCommand(launchController: LaunchController): (item?: NextStepTreeItem | string) => Promise<void> {
  return async (item?: NextStepTreeItem | string) => {
    const stepId = typeof item === 'string' ? item : item?.step.id;
    if (!stepId) {
      void vscode.window.showWarningMessage('No next step was selected to spawn.');
      return;
    }

    await launchController.spawnById(stepId);
  };
}