import * as vscode from 'vscode';

export class SidecarWatcher implements vscode.Disposable {
  private watcher: vscode.FileSystemWatcher | undefined;

  public constructor(
    private readonly workspaceFolder: vscode.WorkspaceFolder,
    private readonly onInvalidate: () => void
  ) {}

  public watch(relativePath: string): void {
    this.dispose();
    const normalizedPath = relativePath.replace(/\\/g, '/');
    this.watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(this.workspaceFolder, normalizedPath)
    );

    const refresh = () => {
      this.onInvalidate();
    };

    this.watcher.onDidChange(refresh);
    this.watcher.onDidCreate(refresh);
    this.watcher.onDidDelete(refresh);
  }

  public dispose(): void {
    this.watcher?.dispose();
    this.watcher = undefined;
  }
}