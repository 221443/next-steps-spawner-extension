import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import type * as vscode from 'vscode';
import type { MementoLike } from '../../src/state/nextStepStore';

class FakeMemento implements MementoLike {
  private readonly values = new Map<string, unknown>();

  public get<T>(key: string, defaultValue: T): T {
    return (this.values.get(key) as T | undefined) ?? defaultValue;
  }

  public async update(key: string, value: unknown): Promise<void> {
    this.values.set(key, value);
  }
}

export async function createFakeExtensionContext(prefix = 'next-step-spawner-test'): Promise<vscode.ExtensionContext> {
  const vscodeModule = await import('vscode');
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `${prefix}-`));
  const storageUri = vscodeModule.Uri.file(tempDir);
  const extensionUri = vscodeModule.Uri.file(path.resolve(__dirname, '..', '..', '..'));
  const fakeState = new FakeMemento();

  return {
    subscriptions: [],
    workspaceState: fakeState as unknown as vscode.Memento,
    globalState: fakeState as unknown as vscode.Memento,
    storageUri,
    globalStorageUri: storageUri,
    extensionUri,
    extensionPath: extensionUri.fsPath,
    environmentVariableCollection: {} as vscode.EnvironmentVariableCollection,
    asAbsolutePath: (relativePath: string) => path.join(extensionUri.fsPath, relativePath),
    extensionMode: vscodeModule.ExtensionMode.Test,
    logUri: storageUri,
    logPath: storageUri.fsPath,
    storagePath: storageUri.fsPath,
    globalStoragePath: storageUri.fsPath,
    secrets: {
      get: async () => undefined,
      store: async () => undefined,
      delete: async () => undefined,
      onDidChange: () => ({ dispose: () => undefined })
    } as unknown as vscode.SecretStorage,
    extension: {} as vscode.Extension<unknown>,
    languageModelAccessInformation: {} as vscode.LanguageModelAccessInformation
  } as unknown as vscode.ExtensionContext;
}

export function createFakeMemento(): MementoLike {
  return new FakeMemento();
}