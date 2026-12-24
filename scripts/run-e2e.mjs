import { spawnSync } from 'node:child_process';

const result = spawnSync('npx', ['playwright', 'test', '--config=playwright.config.ts'], {
  stdio: 'inherit',
  shell: false,
});

process.exit(result.status ?? 1);
