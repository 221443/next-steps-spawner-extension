import * as vscode from 'vscode';

export class NextStepOutputChannel {
  private readonly channel = vscode.window.createOutputChannel('Next Step Spawner');

  public constructor(private readonly enabled: boolean) {}

  public info(message: string): void {
    if (!this.enabled) {
      return;
    }

    this.channel.appendLine(`[INFO ${new Date().toISOString()}] ${message}`);
  }

  public warn(message: string): void {
    if (!this.enabled) {
      return;
    }

    this.channel.appendLine(`[WARN ${new Date().toISOString()}] ${message}`);
  }

  public error(message: string): void {
    if (!this.enabled) {
      return;
    }

    this.channel.appendLine(`[ERROR ${new Date().toISOString()}] ${message}`);
  }

  public show(preserveFocus = false): void {
    this.channel.show(preserveFocus);
  }

  public dispose(): void {
    this.channel.dispose();
  }
}