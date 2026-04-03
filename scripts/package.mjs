import { execSync } from 'node:child_process';

execSync('npm run package', { stdio: 'inherit' });