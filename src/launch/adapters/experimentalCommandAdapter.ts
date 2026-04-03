import * as vscode from 'vscode';
import type { LaunchAdapter, LaunchAdapterContext } from '../types';

export class ExperimentalCommandAdapter implements LaunchAdapter {
  public readonly id = 'experimentalCommand' as const;

  public async launch(
    step: { id: string },
    prompt: string,
    context: LaunchAdapterContext
  ): Promise<{ adapterId: 'experimentalCommand'; detail: string }> {
    const commandId = context.settings.launch.experimentalCommandId.trim();
    if (!commandId) {
      throw new Error('The experimental command adapter requires nextStepSpawner.launch.experimentalCommandId.');
    }

    await vscode.commands.executeCommand(commandId, {
      prompt,
      stepId: step.id
    });

    return {
      adapterId: this.id,
      detail: `Experimental command ${commandId} executed.`
    };
  }
}