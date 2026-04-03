import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = path.join(root, 'test', 'fixtures', 'valid-payload.json');
const target = path.join(root, 'test', 'e2e', 'sampleWorkspace', '.next-step-spawner', 'latest.json');

await fs.copyFile(source, target);
console.log(`Copied ${source} to ${target}`);