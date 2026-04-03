import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export function getRepositoryRoot(): string {
  return path.resolve(__dirname, '..', '..', '..');
}

export function getSampleWorkspaceRoot(): string {
  return path.join(getRepositoryRoot(), 'test', 'e2e', 'sampleWorkspace');
}

export async function readFixture(relativePath: string): Promise<string> {
  return fs.readFile(path.join(getRepositoryRoot(), 'test', 'fixtures', relativePath), 'utf8');
}

export async function writeSampleWorkspaceFile(relativePath: string, content: string): Promise<void> {
  const fullPath = path.join(getSampleWorkspaceRoot(), relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');
}