import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const child = spawn(
  process.execPath,
  [
    fileURLToPath(new URL('node_modules/vitest/vitest.mjs', root)),
    'run',
    '--config',
    'vitest.america-new-york.config.mjs',
  ],
  {
    cwd: root,
    env: { ...process.env, TZ: 'America/New_York' },
    stdio: 'inherit',
  }
);

child.on('error', error => {
  console.error('Could not start dashboard timezone tests:', error);
  process.exitCode = 1;
});

child.on('close', (code, signal) => {
  if (signal) {
    console.error(`Dashboard timezone tests terminated by ${signal}`);
  }
  process.exitCode = signal || code === null || code < 0 ? 1 : code;
});
