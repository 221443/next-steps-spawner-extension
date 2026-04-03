import * as vscode from 'vscode';

export function resolveWorkspaceFileUri(workspaceFolder: vscode.WorkspaceFolder, relativePath: string): vscode.Uri {
  const segments = relativePath.split(/[\\/]+/).filter(Boolean);
  return vscode.Uri.joinPath(workspaceFolder.uri, ...segments);
}