import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const rootDir = resolve(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const skipE2e = args.has('--skip-e2e') || process.env.SKIP_E2E === '1';
const online = args.has('--online');

function buildEnv() {
  const pathEntries = [];
  const cargoBin = resolve(homedir(), '.cargo/bin');
  if (existsSync(cargoBin)) {
    pathEntries.push(cargoBin);
  }
  pathEntries.push('/usr/bin');
  if (process.env.PATH) {
    pathEntries.push(process.env.PATH);
  }
  return {
    ...process.env,
    PATH: pathEntries.join(':'),
    ASTRO_TELEMETRY_DISABLED: '1',
  };
}

function findBin(preferred, fallback) {
  return existsSync(preferred) ? preferred : fallback;
}

const env = buildEnv();
const cargoBin = findBin(resolve(homedir(), '.cargo/bin/cargo'), 'cargo');
const pnpmBin = findBin('/usr/bin/pnpm', 'pnpm');
const offlineFlag = online ? [] : ['--offline'];

const steps = [
  { name: 'cargo fmt', cmd: cargoBin, args: ['fmt', '--all', '--', '--check'] },
  {
    name: 'cargo clippy',
    cmd: cargoBin,
    args: ['clippy', '--workspace', '--all-targets', '--all-features', ...offlineFlag, '--', '-D', 'warnings'],
  },
  { name: 'cargo test', cmd: cargoBin, args: ['test', '--workspace', ...offlineFlag] },
  { name: 'pnpm build', cmd: pnpmBin, args: ['run', 'build'] },
  { name: 'pnpm typecheck', cmd: pnpmBin, args: ['run', 'typecheck'] },
  { name: 'pnpm test:js', cmd: pnpmBin, args: ['run', 'test:js'] },
  { name: 'pnpm verify:packages', cmd: pnpmBin, args: ['run', 'verify:packages'] },
  {
    name: 'cargo package wasmflow-core',
    cmd: cargoBin,
    args: ['package', '--allow-dirty', ...offlineFlag, '-p', 'wasmflow-core'],
  },
  { name: 'pnpm build:astro', cmd: pnpmBin, args: ['run', 'build:astro'] },
];

if (!skipE2e) {
  steps.push({ name: 'pnpm test:e2e', cmd: pnpmBin, args: ['run', 'test:e2e'] });
}

const results = [];
const totalStart = performance.now();

console.log(
  `[ci:local] Running ${steps.length} steps (${online ? 'online' : 'offline'}${skipE2e ? ', skip-e2e' : ''})`,
);

let failedCode = 0;

for (const [index, step] of steps.entries()) {
  const label = `[${index + 1}/${steps.length}] ${step.name}`;
  console.log(`\n=== ${label} ===`);
  console.log(`$ ${step.cmd} ${step.args.join(' ')}`);

  const start = performance.now();
  const proc = spawnSync(step.cmd, step.args, {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });
  const elapsedSec = ((performance.now() - start) / 1000).toFixed(2);
  const ok = proc.status === 0;
  results.push({ name: step.name, ok, elapsedSec });

  if (!ok) {
    failedCode = proc.status ?? 1;
    console.error(`\n[ci:local] FAILED at ${step.name} after ${elapsedSec}s (exit ${failedCode})`);
    break;
  }
}

const totalSec = ((performance.now() - totalStart) / 1000).toFixed(2);
const nameWidth = Math.max('Step'.length, ...results.map((r) => r.name.length));

console.log('\n=== ci:local Summary ===');
console.log(`${'Step'.padEnd(nameWidth)} | Status | Duration`);
console.log(`${'-'.repeat(nameWidth)}-+--------+---------`);
for (const row of results) {
  console.log(`${row.name.padEnd(nameWidth)} | ${(row.ok ? 'PASS' : 'FAIL').padEnd(6)} | ${row.elapsedSec}s`);
}
if (skipE2e) {
  console.log(`${'pnpm test:e2e'.padEnd(nameWidth)} | SKIP   | -`);
}
console.log(`Total: ${totalSec}s`);

process.exit(failedCode);
