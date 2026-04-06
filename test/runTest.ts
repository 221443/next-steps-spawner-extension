import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runTests } from '@vscode/test-electron';

function resolveVsCodeExecutablePath(): string | undefined {
  const candidates = [
    process.env.VSCODE_EXECUTABLE_PATH,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Programs', 'Microsoft VS Code', 'Code.exe') : undefined,
    'C:\\Program Files\\Microsoft VS Code\\Code.exe',
    'C:\\Program Files (x86)\\Microsoft VS Code\\Code.exe'
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function main(): Promise<void> {
  const label = process.argv[2] ?? 'all';
  const extensionDevelopmentPath = path.resolve(__dirname, '..', '..');
  const extensionTestsPath = path.resolve(__dirname, 'suite', 'index.js');
  const launchWorkspace =
    label === 'e2e'
      ? path.resolve(extensionDevelopmentPath, 'test', 'e2e', 'sampleWorkspace')
      : extensionDevelopmentPath;
  const vscodeExecutablePath = resolveVsCodeExecutablePath();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'next-step-spawner-user-data-'));
  const extensionsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'next-step-spawner-extensions-'));

  await runTests({
    extensionDevelopmentPath,
    extensionTestsPath,
    vscodeExecutablePath,
    launchArgs: [
      launchWorkspace,
      '--disable-extensions',
      '--disable-updates',
      '--skip-release-notes',
      '--disable-workspace-trust',
      '--user-data-dir',
      userDataDir,
      '--extensions-dir',
      extensionsDir
    ],
    extensionTestsEnv: {
      NEXT_STEP_SPAWNER_TEST_LABEL: label
    }
  });
}

void main().catch((error) => {
  console.error('Extension-host tests could not start.');
  console.error('If the console shows "Code is currently being updated", close pending VS Code updaters and rerun the integration or e2e suite after the update lock clears.');
  console.error(error);
  process.exit(1);
});