import * as vscode from 'vscode';
import type { StoredNextStep } from '../contracts/nextStep';
import { NextStepStore } from '../state/nextStepStore';

function iconForStatus(status: StoredNextStep['status']): vscode.ThemeIcon {
  switch (status) {
    case 'pending':
      return new vscode.ThemeIcon('circle-large-outline');
    case 'launched':
      return new vscode.ThemeIcon('rocket');
    case 'completed':
      return new vscode.ThemeIcon('check');
    case 'failed':
      return new vscode.ThemeIcon('warning');
    default:
      return new vscode.ThemeIcon('circle-slash');
  }
}

export class NextStepTreeItem extends vscode.TreeItem {
  public constructor(public readonly step: StoredNextStep) {
    super(step.title, vscode.TreeItemCollapsibleState.None);
    this.description = step.tags.length > 0 ? step.tags.join(', ') : step.sourceAgent;
    this.tooltip = new vscode.MarkdownString(
      [
        `**Status:** ${step.status}`,
        `**Source session:** ${step.sourceSessionId}`,
        `**Priority:** ${step.priority}`,
        `**Tags:** ${step.tags.length > 0 ? step.tags.join(', ') : 'none'}`,
        `**Iterations:** ${step.iterationCount}`,
        '',
        '**Prompt preview:**',
        '```text',
        step.prompt.slice(0, 400),
        '```'
      ].join('\n')
    );
    this.contextValue = step.status;
    this.iconPath = iconForStatus(step.status);
    this.command = {
      command: 'nextStepSpawner.inspect',
      title: 'Inspect Next Step',
      arguments: [this]
    };
  }
}

export class NextStepsTreeProvider implements vscode.TreeDataProvider<NextStepTreeItem>, vscode.Disposable {
  private readonly emitter = new vscode.EventEmitter<NextStepTreeItem | undefined>();

  private readonly subscription: { dispose(): void };

  public readonly onDidChangeTreeData = this.emitter.event;

  public constructor(private readonly store: NextStepStore) {
    this.subscription = this.store.onDidChange(() => {
      this.emitter.fire(undefined);
    });
  }

  public getTreeItem(element: NextStepTreeItem): vscode.TreeItem {
    return element;
  }

  public getChildren(): NextStepTreeItem[] {
    return this.store.list().map((step) => new NextStepTreeItem(step));
  }

  public getById(id: string): NextStepTreeItem | undefined {
    const step = this.store.getById(id);
    return step ? new NextStepTreeItem(step) : undefined;
  }

  public refresh(): void {
    this.emitter.fire(undefined);
  }

  public dispose(): void {
    this.subscription.dispose();
    this.emitter.dispose();
  }
}