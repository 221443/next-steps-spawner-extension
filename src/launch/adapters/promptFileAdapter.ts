import * as vscode from 'vscode';
import type { LaunchAdapter, LaunchAdapterContext } from '../types';

export class PromptFileAdapter implements LaunchAdapter {
  public readonly id = 'promptFile' as const;

  public async launch(
    step: { id: string; title: string },
    prompt: string,
    context: LaunchAdapterContext
  ): Promise<{ adapterId: 'promptFile'; detail: string; promptFileUri: vscode.Uri }> {
    const storageUri = context.extensionContext.storageUri ?? context.extensionContext.globalStorageUri;
    if (!storageUri) {
      throw new Error('No extension storage URI is available for prompt file generation.');
    }

    const promptsFolder = vscode.Uri.joinPath(storageUri, 'prompts');
    await vscode.workspace.fs.createDirectory(promptsFolder);

    const fileUri = vscode.Uri.joinPath(promptsFolder, `${Date.now()}-${step.id}.md`);
    const fileContents = `# ${step.title}\n\n\`\`\`text\n${prompt}\n\`\`\`\n`;

    await vscode.workspace.fs.writeFile(fileUri, Buffer.from(fileContents, 'utf8'));

    const document = await vscode.workspace.openTextDocument(fileUri);
    await vscode.window.showTextDocument(document, { preview: false });
    void vscode.window.showInformationMessage('Next step prompt file created and opened.');

    return {
      adapterId: this.id,
      detail: 'Prompt file opened for review.',
      promptFileUri: fileUri
    };
  }
}