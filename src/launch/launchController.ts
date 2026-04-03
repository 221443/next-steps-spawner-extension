import * as vscode from 'vscode';
import { readSettings } from '../config/settings';
import type { StoredNextStep } from '../contracts/nextStep';
import { NextStepStore } from '../state/nextStepStore';
import { NextStepOutputChannel } from '../ui/outputChannel';
import { buildLaunchPrompt, buildRepeatCycleEntries } from './promptBuilder';
import type { LaunchAdapter } from './types';
import { ClipboardFallbackAdapter } from './adapters/clipboardFallbackAdapter';
import { PromptFileAdapter } from './adapters/promptFileAdapter';
import { ExperimentalCommandAdapter } from './adapters/experimentalCommandAdapter';

function getRepeatIterationLimit(step: StoredNextStep, configuredLimit: number): number {
  const trimmedHint = step.repeatHint?.trim().toLowerCase();

  if (!trimmedHint || trimmedHint === 'default') {
    return configuredLimit;
  }

  if (trimmedHint === 'disabled') {
    return 0;
  }

  if (trimmedHint === 'single-pass') {
    return Math.min(1, configuredLimit);
  }

  const match = /^max:(\d+)$/.exec(trimmedHint);
  if (match) {
    return Math.min(configuredLimit, Number.parseInt(match[1], 10));
  }

  return configuredLimit;
}

export class LaunchController {
  private readonly clipboardAdapter = new ClipboardFallbackAdapter();

  private readonly promptFileAdapter = new PromptFileAdapter();

  private readonly experimentalCommandAdapter = new ExperimentalCommandAdapter();

  public constructor(
    private readonly extensionContext: vscode.ExtensionContext,
    private readonly workspaceFolder: vscode.WorkspaceFolder | undefined,
    private readonly store: NextStepStore,
    private readonly output: NextStepOutputChannel
  ) {}

  public async spawnById(stepId: string): Promise<StoredNextStep | undefined> {
    const step = this.store.getById(stepId);
    if (!step) {
      void vscode.window.showWarningMessage(`Next step not found: ${stepId}`);
      return undefined;
    }

    return this.spawn(step);
  }

  public async spawn(step: StoredNextStep): Promise<StoredNextStep> {
    const settings = readSettings(this.workspaceFolder);
    const prompt = buildLaunchPrompt(step, settings.llm);

    try {
      this.output.info(`Opening fresh chat for step ${step.id}.`);
      await vscode.commands.executeCommand('workbench.action.chat.open');
      await vscode.commands.executeCommand('workbench.action.chat.newChat');
    } catch (error) {
      this.output.warn(`Fresh chat commands failed for ${step.id}: ${error instanceof Error ? error.message : String(error)}`);
    }

    const adapter = this.resolveAdapter();

    try {
      const adapterResult = await adapter.launch(step, prompt, {
        extensionContext: this.extensionContext,
        workspaceFolder: this.workspaceFolder,
        settings,
        output: this.output
      });
      this.output.info(`Launch adapter used for ${step.id}: ${adapterResult.adapterId}. ${adapterResult.detail}`);

      const targetStatus = settings.launch.autoMarkLaunched ? 'launched' : step.status;
      const updated = await this.store.updateStatus(step.id, targetStatus, {
        incrementLaunch: true,
        launchPrompt: prompt
      });

      const iterationLimit = settings.repeatCycle.enabled
        ? getRepeatIterationLimit(updated, settings.repeatCycle.maxIterations)
        : 0;
      if (iterationLimit > 0) {
        const entries = buildRepeatCycleEntries(updated, settings.llm, iterationLimit);
        await this.store.appendRepeatHistory(updated.id, entries);
        this.output.info(`Repeat cycle ran ${entries.length} iteration(s) for ${updated.id}.`);
      }

      return this.store.getById(step.id) ?? updated;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.output.error(`Launch failed for ${step.id}: ${message}`);
      await this.store.updateStatus(step.id, 'failed', { error: message, launchPrompt: prompt });
      throw error;
    }
  }

  private resolveAdapter(): LaunchAdapter {
    const settings = readSettings(this.workspaceFolder);

    if (settings.launch.adapter === 'promptFile') {
      if (this.extensionContext.storageUri || this.extensionContext.globalStorageUri) {
        return this.promptFileAdapter;
      }

      this.output.warn('Prompt file adapter requested without a storage URI. Falling back to clipboard.');
      return this.clipboardAdapter;
    }

    if (settings.launch.adapter === 'experimentalCommand') {
      if (!settings.launch.enableExperimentalCommand) {
        this.output.warn('Experimental command adapter requested while the feature flag is disabled. Falling back to clipboard.');
        return this.clipboardAdapter;
      }

      return this.experimentalCommandAdapter;
    }

    return this.clipboardAdapter;
  }
}