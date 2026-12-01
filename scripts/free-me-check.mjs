/** Re-checks every puzzle in Free Me's bank with the game's own solver (a few minutes). */
import { spawnSync } from 'node:child_process';

const run = spawnSync('npx vitest run src/games/executive/ClearTheWay/__tests__/bank.test.ts', {
  shell: true, stdio: 'inherit', env: { ...process.env, VITE_FREEME_FULL: '1' },
});
process.exit(run.status ?? 1);
