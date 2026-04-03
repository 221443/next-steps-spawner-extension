import * as fs from 'node:fs';
import * as path from 'node:path';
import Mocha from 'mocha';

function collectFiles(root: string): string[] {
  const entries = fs.readdirSync(root, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
      continue;
    }

    if (entry.isFile() && fullPath.endsWith('.test.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

function shouldInclude(filePath: string, label: string): boolean {
  if (label === 'all') {
    return true;
  }

  return filePath.includes(`${path.sep}${label}${path.sep}`);
}

export async function run(): Promise<void> {
  const mocha = new Mocha({
    ui: 'bdd',
    color: true,
    timeout: 30_000
  });
  const label = process.env.NEXT_STEP_SPAWNER_TEST_LABEL ?? 'all';
  const testRoot = path.resolve(__dirname, '..');
  const files = collectFiles(testRoot).filter((file) => shouldInclude(file, label));

  files.forEach((file) => mocha.addFile(file));

  await new Promise<void>((resolve, reject) => {
    mocha.run((failures) => {
      if (failures > 0) {
        reject(new Error(`${failures} test(s) failed.`));
        return;
      }

      resolve();
    });
  });
}

void run();