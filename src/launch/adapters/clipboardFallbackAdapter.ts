import * as vscode from 'vscode';
import type { LaunchAdapter } from '../types';

export class ClipboardFallbackAdapter implements LaunchAdapter {
  public readonly id = 'clipboardFallback' as const;

  public async launch(_step: unknown, prompt: string): Promise<{ adapterId: 'clipboardFallback'; detail: string }> {
    await vscode.env.clipboard.writeText(prompt);
    void vscode.window.showInformationMessage('Next step prompt copied to the clipboard. Paste it into the new chat session and submit.');

    return {
      adapterId: this.id,
      detail: 'Prompt copied to clipboard.'
    };
  }
}