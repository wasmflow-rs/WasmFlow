import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const flags = new Set(argv);

const isPublish = flags.has('--publish');
const allowDirty = flags.has('--allow-dirty');
const skipCi = flags.has('--skip-ci');
const skipE2e = flags.has('--skip-e2e') || process.env.SKIP_E2E === '1';
const online = flags.has('--online');
const forceOffline = flags.has('--offline');
const useOffline = isPublish ? false : forceOffline || !online;

const onlyArg = argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice('--only='.length) : null;
if (only !== null && only !== 'cargo' && only !== 'npm') {
  console.error(`[release:local] Invalid --only=${only}. Expected --only=cargo or --only=npm.`);
  process.exit(1);
}

const runCargo = only === null || only === 'cargo';
const runNpm = only === null || only === 'npm';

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
const nodeBin = findBin('/usr/bin/node', 'node');
const pnpmBin = findBin('/usr/bin/pnpm', 'pnpm');

function run(label, cmd, args) {
  console.log(`\n=== ${label} ===`);
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const proc = spawnSync(cmd, args, {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });
  if (proc.status !== 0) {
    const code = proc.status ?? 1;
    console.error(`[release:local] FAILED at ${label} (exit ${code})`);
    process.exit(code);
  }
}

console.log(
  `[release:local] Mode: ${isPublish ? 'PUBLISH' : 'DRY-RUN'} | Scope: ${only ?? 'cargo+npm'} | Network: ${useOffline ? 'offline' : 'online'}`,
);

if (isPublish && !allowDirty) {
  const status = spawnSync('git', ['status', '--porcelain'], {
    cwd: rootDir,
    env,
    encoding: 'utf8',
  });
  if (status.status !== 0) {
    console.error('[release:local] Failed to check git status.');
    process.exit(status.status ?? 1);
  }
  if (status.stdout.trim().length > 0) {
    console.error('[release:local] Refusing to publish from a dirty working tree:');
    console.error(status.stdout.trim());
    process.exit(1);
  }
}

if (!skipCi) {
  const ciArgs = [resolve(rootDir, 'scripts/ci-local.mjs')];
  if (skipE2e) {
    ciArgs.push('--skip-e2e');
  }
  if (!useOffline) {
    ciArgs.push('--online');
  }
  run('Local CI preflight', nodeBin, ciArgs);
}

if (isPublish) {
  if (runCargo) {
    const cargoPublishArgs = ['publish', '--workspace', '--locked'];
    if (allowDirty) {
      cargoPublishArgs.push('--allow-dirty');
    }
    run('Publish Rust crates', cargoBin, cargoPublishArgs);
  }
  if (runNpm) {
    run('Publish npm packages', pnpmBin, [
      '--filter',
      './packages/*',
      'publish',
      '--access',
      'public',
      '--no-git-checks',
    ]);
  }
  console.log('\n[release:local] Publish completed.');
} else {
  if (runCargo) {
    if (useOffline) {
      run('Package wasmflow-core (offline dry-run)', cargoBin, [
        'package',
        '--allow-dirty',
        '--offline',
        '-p',
        'wasmflow-core',
      ]);
      run('List wasmflow-wasm package (offline dry-run)', cargoBin, [
        'package',
        '--list',
        '--allow-dirty',
        '--offline',
        '-p',
        'wasmflow-wasm',
      ]);
    } else {
      run('Cargo publish dry-run wasmflow-core', cargoBin, [
        'publish',
        '--dry-run',
        '--locked',
        '-p',
        'wasmflow-core',
      ]);
      run('List wasmflow-wasm package', cargoBin, [
        'package',
        '--list',
        '--locked',
        '-p',
        'wasmflow-wasm',
      ]);
    }
  }
  if (runNpm) {
    run('Verify npm & Rust packages', nodeBin, [resolve(rootDir, 'scripts/verify-packages.mjs')]);
    if (!useOffline) {
      run('pnpm publish dry-run', pnpmBin, [
        '--filter',
        './packages/*',
        'publish',
        '--dry-run',
        '--no-git-checks',
      ]);
    }
  }
  console.log('\n[release:local] Dry-run completed successfully.');
}
