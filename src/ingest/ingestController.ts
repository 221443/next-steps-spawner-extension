import * as vscode from 'vscode';
import { readSettings } from '../config/settings';
import type { IngestMode } from '../contracts/nextStep';
import { NextStepStore } from '../state/nextStepStore';
import { parseTranscriptPayload } from './transcriptParser';
import { validatePayload } from './payloadValidator';
import { SidecarWatcher } from './sidecarWatcher';
import { resolveWorkspaceFileUri } from '../util/paths';
import { NextStepOutputChannel } from '../ui/outputChannel';
import { ValidationError } from '../util/errors';

export interface RefreshResult {
  loaded: boolean;
  mode?: IngestMode;
  path?: string;
  message: string;
}

function formatError(error: unknown): string {
  if (error instanceof ValidationError && error.details) {
    return `${error.message} ${error.details}`;
  }

  return error instanceof Error ? error.message : String(error);
}

export class IngestController implements vscode.Disposable {
  private readonly watcher: SidecarWatcher | undefined;

  public constructor(
    private readonly workspaceFolder: vscode.WorkspaceFolder | undefined,
    private readonly store: NextStepStore,
    private readonly output: NextStepOutputChannel
  ) {
    this.watcher = workspaceFolder ? new SidecarWatcher(workspaceFolder, () => void this.refresh(false)) : undefined;
  }

  public async initialize(context: vscode.ExtensionContext): Promise<void> {
    await this.configureWatcher();

    context.subscriptions.push(
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('nextStepSpawner')) {
          void this.configureWatcher();
          void this.refresh(false);
        }
      })
    );
  }

  public async refresh(showNotifications = true): Promise<RefreshResult> {
    if (!this.workspaceFolder) {
      const message = 'Next Step Spawner requires an open workspace folder.';
      this.output.warn(message);
      if (showNotifications) {
        void vscode.window.showWarningMessage(message);
      }

      return { loaded: false, message };
    }

    const settings = readSettings(this.workspaceFolder);
    const uri = resolveWorkspaceFileUri(this.workspaceFolder, settings.ingest.path);
    this.output.info(`Refreshing next steps from ${settings.ingest.mode} at ${settings.ingest.path}.`);

    try {
      const fileBytes = await vscode.workspace.fs.readFile(uri);
      const text = Buffer.from(fileBytes).toString('utf8');
      const raw = settings.ingest.mode === 'sidecar-file' ? JSON.parse(text) : parseTranscriptPayload(text);
      const payload = validatePayload(raw);
      const result = await this.store.ingest(payload, {
        sourceMode: settings.ingest.mode,
        sourcePath: settings.ingest.path
      });

      const message = `Loaded ${result.upserted} updated step(s) from ${settings.ingest.path}.`;
      this.output.info(`${message} ${result.unchanged} step(s) unchanged.`);
      if (showNotifications) {
        void vscode.window.showInformationMessage(message);
      }

      return {
        loaded: true,
        mode: settings.ingest.mode,
        path: settings.ingest.path,
        message
      };
    } catch (error) {
      const message = formatError(error);
      this.output.error(`Refresh failed for ${settings.ingest.path}: ${message}`);

      if (showNotifications) {
        void vscode.window.showWarningMessage(`Next Step Spawner refresh failed: ${message}`);
      }

      return {
        loaded: false,
        mode: settings.ingest.mode,
        path: settings.ingest.path,
        message
      };
    }
  }

  public dispose(): void {
    this.watcher?.dispose();
  }

  private async configureWatcher(): Promise<void> {
    if (!this.workspaceFolder || !this.watcher) {
      return;
    }

    const settings = readSettings(this.workspaceFolder);
    this.watcher.watch(settings.ingest.path);
    this.output.info(`Watching ${settings.ingest.path} for next-step updates.`);
  }
}