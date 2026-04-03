import * as vscode from 'vscode';
import { NextStepStore } from '../state/nextStepStore';
import { openStepMarkdown } from '../ui/markdownPreview';
import { NextStepTreeItem } from '../ui/nextStepsTreeProvider';

export function createInspectStepCommand(store: NextStepStore): (item?: NextStepTreeItem | string) => Promise<void> {
  return async (item?: NextStepTreeItem | string) => {
    const stepId = typeof item === 'string' ? item : item?.step.id;
    if (!stepId) {
      void vscode.window.showWarningMessage('No next step was selected to inspect.');
      return;
    }

    const step = store.getById(stepId);
    if (!step) {
      void vscode.window.showWarningMessage(`Next step not found: ${stepId}`);
      return;
    }

    await openStepMarkdown(step);
  };
}