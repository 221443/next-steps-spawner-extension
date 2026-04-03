import * as vscode from 'vscode';
import { NextStepStore } from '../state/nextStepStore';
import { NextStepTreeItem } from '../ui/nextStepsTreeProvider';

export function createCompleteStepCommand(store: NextStepStore): (item?: NextStepTreeItem | string) => Promise<void> {
  return async (item?: NextStepTreeItem | string) => {
    const stepId = typeof item === 'string' ? item : item?.step.id;
    if (!stepId) {
      void vscode.window.showWarningMessage('No next step was selected to complete.');
      return;
    }

    await store.updateStatus(stepId, 'completed');
  };
}