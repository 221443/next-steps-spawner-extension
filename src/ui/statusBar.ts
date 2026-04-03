import * as vscode from 'vscode';
import { NextStepStore } from '../state/nextStepStore';

export class NextStepStatusBar implements vscode.Disposable {
  private readonly statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);

  private readonly subscription: { dispose(): void };

  public constructor(private readonly store: NextStepStore) {
    this.subscription = this.store.onDidChange(() => {
      this.refresh();
    });
    this.statusBarItem.command = 'nextStepSpawner.pickStep';
    this.statusBarItem.name = 'Next Step Spawner';
    this.refresh();
  }

  public refresh(): void {
    const summary = this.store.summary();
    const attentionCount = summary.failed > 0 ? `${summary.failed} failed` : `${summary.pending}`;

    if (summary.pending === 0 && summary.failed === 0) {
      this.statusBarItem.hide();
      return;
    }

    this.statusBarItem.text = `$(debug-step-over) Next Steps: ${attentionCount}`;
    this.statusBarItem.tooltip = `Pending: ${summary.pending}, Failed: ${summary.failed}, Launched: ${summary.launched}`;
    this.statusBarItem.show();
  }

  public dispose(): void {
    this.subscription.dispose();
    this.statusBarItem.dispose();
  }
}