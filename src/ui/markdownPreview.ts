import * as vscode from 'vscode';
import type { StoredNextStep } from '../contracts/nextStep';

export function buildStepMarkdown(step: StoredNextStep): string {
  return [
    `# ${step.title}`,
    '',
    `- Status: ${step.status}`,
    `- Step id: ${step.id}`,
    `- Source session: ${step.sourceSessionId}`,
    `- Source agent: ${step.sourceAgent}`,
    `- Recommended agent: ${step.agent}`,
    `- Priority: ${step.priority}`,
    `- Tags: ${step.tags.length > 0 ? step.tags.join(', ') : 'none'}`,
    `- Files: ${step.files.length > 0 ? step.files.join(', ') : 'none'}`,
    `- Launch count: ${step.launchCount}`,
    `- Repeat iterations: ${step.iterationCount}`,
    '',
    '## Prompt',
    '',
    '```text',
    step.prompt,
    '```',
    '',
    '## Last Launch Prompt',
    '',
    '```text',
    step.lastLaunchPrompt ?? 'No launch prompt generated yet.',
    '```'
  ].join('\n');
}

export async function openStepMarkdown(step: StoredNextStep): Promise<void> {
  const document = await vscode.workspace.openTextDocument({
    content: buildStepMarkdown(step),
    language: 'markdown'
  });

  await vscode.window.showTextDocument(document, {
    preview: false,
    viewColumn: vscode.ViewColumn.Beside
  });
}