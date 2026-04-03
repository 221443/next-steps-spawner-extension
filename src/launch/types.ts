import * as vscode from 'vscode';
import type { LaunchAdapterId, StoredNextStep } from '../contracts/nextStep';
import type { ExtensionSettings } from '../contracts/settings';
import { NextStepOutputChannel } from '../ui/outputChannel';

export interface LaunchAdapterResult {
  adapterId: LaunchAdapterId;
  detail: string;
  promptFileUri?: vscode.Uri;
}

export interface LaunchAdapterContext {
  extensionContext: vscode.ExtensionContext;
  workspaceFolder: vscode.WorkspaceFolder | undefined;
  settings: ExtensionSettings;
  output: NextStepOutputChannel;
}

export interface LaunchAdapter {
  readonly id: LaunchAdapterId;
  launch(step: StoredNextStep, prompt: string, context: LaunchAdapterContext): Promise<LaunchAdapterResult>;
}