import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const rootDir = resolve(import.meta.dirname, '..');
const isDev = process.argv.includes('--dev');
const profile = isDev ? 'debug' : 'release';
const outDir = resolve(rootDir, 'packages/system/pkg');

function findWasmBindgen() {
  if (process.env.WASM_BINDGEN && existsSync(process.env.WASM_BINDGEN)) {
    return process.env.WASM_BINDGEN;
  }

  const which = spawnSync('which', ['wasm-bindgen'], { encoding: 'utf8' });
  if (which.status === 0) {
    const found = which.stdout.trim();
    if (found && existsSync(found)) {
      return found;
    }
  }

  const cached = resolve(homedir(), '.cache/trunk/wasm-bindgen-0.2.130/wasm-bindgen');
  if (existsSync(cached)) {
    return cached;
  }

  throw new Error(
    'Could not find wasm-bindgen CLI (0.2.130). Set WASM_BINDGEN or install wasm-bindgen 0.2.130.',
  );
}

function findWasmOpt() {
  const which = spawnSync('which', ['wasm-opt'], { encoding: 'utf8' });
  if (which.status === 0) {
    const found = which.stdout.trim();
    if (found && existsSync(found)) {
      return found;
    }
  }

  return null;
}

function findCargo() {
  if (process.env.CARGO && existsSync(process.env.CARGO)) {
    return process.env.CARGO;
  }

  const rustupCargo = resolve(homedir(), '.cargo/bin/cargo');
  if (existsSync(rustupCargo)) {
    return rustupCargo;
  }

  return 'cargo';
}

const cargoBin = findCargo();
const rustupBinDir = resolve(homedir(), '.cargo/bin');
const cargoEnv = existsSync(rustupBinDir)
  ? { ...process.env, PATH: `${rustupBinDir}:${process.env.PATH ?? ''}` }
  : process.env;

const cargoArgs = ['build', '-p', 'wasmflow-wasm', '--target', 'wasm32-unknown-unknown', '--offline'];
if (isDev) {
  cargoArgs.push('--features', 'debug');
} else {
  cargoArgs.push('--release');
}

console.log(`[build-wasm] Running: ${cargoBin} ${cargoArgs.join(' ')}`);
const cargoResult = spawnSync(cargoBin, cargoArgs, {
  cwd: rootDir,
  stdio: 'inherit',
  env: cargoEnv,
});
if (cargoResult.status !== 0) {
  process.exit(cargoResult.status ?? 1);
}

const wasmPath = resolve(rootDir, 'target/wasm32-unknown-unknown', profile, 'wasmflow_wasm.wasm');
if (!existsSync(wasmPath)) {
  throw new Error(`Expected WASM artifact not found at ${wasmPath}`);
}

mkdirSync(outDir, { recursive: true });
const wasmBindgen = findWasmBindgen();
const bindgenArgs = [
  '--target',
  'web',
  '--out-dir',
  outDir,
  '--out-name',
  'wasmflow_wasm',
  wasmPath,
];

console.log(`[build-wasm] Running: ${wasmBindgen} ${bindgenArgs.join(' ')}`);
const bindgenResult = spawnSync(wasmBindgen, bindgenArgs, { cwd: rootDir, stdio: 'inherit' });
if (bindgenResult.status !== 0) {
  process.exit(bindgenResult.status ?? 1);
}

const outWasmPath = resolve(outDir, 'wasmflow_wasm_bg.wasm');
const wasmOpt = isDev ? null : findWasmOpt();
if (wasmOpt) {
  const optTempPath = `${outWasmPath}.opt.tmp`;
  const optArgs = ['-Oz', outWasmPath, '-o', optTempPath];
  console.log(`[build-wasm] Running: ${wasmOpt} ${optArgs.join(' ')}`);
  const optResult = spawnSync(wasmOpt, optArgs, { cwd: rootDir, stdio: 'inherit' });
  if (optResult.status !== 0) {
    rmSync(optTempPath, { force: true });
    process.exit(optResult.status ?? 1);
  }
  renameSync(optTempPath, outWasmPath);
} else if (!isDev) {
  console.log('[build-wasm] wasm-opt not found on PATH; skipping extra -Oz pass');
}

const wasmBytes = readFileSync(outWasmPath);
const gzippedBytes = gzipSync(wasmBytes);
const rawKb = (wasmBytes.length / 1024).toFixed(1);
const gzipKb = (gzippedBytes.length / 1024).toFixed(1);

console.log(`[build-wasm] Generated JS/WASM bindings in ${outDir}`);
console.log(
  `[build-wasm] Size: ${rawKb} KB raw (${wasmBytes.length} bytes) / ${gzipKb} KB gzipped (${gzippedBytes.length} bytes)`,
);
