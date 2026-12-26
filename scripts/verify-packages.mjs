import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..');
const npmBin = existsSync('/usr/bin/npm') ? '/usr/bin/npm' : 'npm';
const cargoBinDir = '/home/salem/.cargo/bin';
const cargoBin = existsSync(`${cargoBinDir}/cargo`) ? `${cargoBinDir}/cargo` : 'cargo';

const NPM_PACKAGES = ['system', 'react', 'svelte', 'vue'];
const RUST_CRATES = ['wasmflow-core', 'wasmflow-wasm'];
const SYSTEM_REQUIRED_PKG_FILES = [
  'pkg/wasmflow_wasm_bg.wasm',
  'pkg/wasmflow_wasm.js',
  'pkg/wasmflow_wasm.d.ts',
];

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) {
    return 'n/a';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function stripLeadingDotSlash(filePath) {
  return filePath.startsWith('./') ? filePath.slice(2) : filePath;
}

function collectExportTargets(value, out) {
  if (typeof value === 'string') {
    if (!value.includes('*')) {
      out.add(stripLeadingDotSlash(value));
    }
    return;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const nested of Object.values(value)) {
      collectExportTargets(nested, out);
    }
  }
}

function collectManifestReferencedFiles(pkgJson) {
  const refs = new Set();
  for (const field of ['main', 'module', 'svelte', 'types']) {
    const val = pkgJson[field];
    if (typeof val === 'string' && val.length > 0 && !val.includes('*')) {
      refs.add(stripLeadingDotSlash(val));
    }
  }
  if (pkgJson.exports !== undefined) {
    collectExportTargets(pkgJson.exports, refs);
  }
  return [...refs];
}

function inspectCssFlatness(css) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const importMatches = withoutComments.match(/@import\b/gi) ?? [];
  const layerMatches = withoutComments.match(/@layer\b/gi) ?? [];
  const withoutStrings = withoutComments
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/url\([^)]*\)/gi, 'url()');
  const nestingMatches = withoutStrings.match(/&/g) ?? [];
  return {
    imports: importMatches.length,
    layers: layerMatches.length,
    nesting: nestingMatches.length,
  };
}

function runNpmPackDryRun(packageDir) {
  const tempRoot = mkdtempSync(join(tmpdir(), 'wasmflow-npm-pack-'));
  const cacheDir = join(tempRoot, 'cache');
  const logsDir = join(tempRoot, 'logs');
  const env = {
    ...process.env,
    PATH: `/usr/bin:${process.env.PATH ?? ''}`,
    npm_config_cache: cacheDir,
    npm_config_logs_dir: logsDir,
    npm_config_update_notifier: 'false',
  };
  try {
    const stdout = execFileSync(npmBin, ['pack', '--dry-run', '--json'], {
      cwd: packageDir,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const parsed = JSON.parse(stdout);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('npm pack --dry-run --json returned an unexpected payload');
    }
    return parsed[0];
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

function runCargoPackageList(crateName) {
  const env = {
    ...process.env,
    PATH: `${cargoBinDir}:${process.env.PATH ?? ''}`,
  };
  // --allow-dirty allows listing files on uncommitted working trees without failing.
  const stdout = execFileSync(
    cargoBin,
    ['package', '--list', '--allow-dirty', '--offline', '-p', crateName],
    {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function verifyNpmPackage(dirName) {
  const packageDir = resolve(repoRoot, 'packages', dirName);
  const pkgJsonPath = resolve(packageDir, 'package.json');
  const pkgJson = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
  const errors = [];

  if (pkgJson.license !== 'MIT') {
    errors.push(`license must be "MIT" (got ${JSON.stringify(pkgJson.license)})`);
  }
  if (!pkgJson.repository || typeof pkgJson.repository !== 'object' || !pkgJson.repository.url) {
    errors.push('repository metadata missing or invalid');
  }
  if (pkgJson.publishConfig?.access !== 'public') {
    errors.push(
      `publishConfig.access must be "public" (got ${JSON.stringify(pkgJson.publishConfig?.access)})`
    );
  }
  if (!Array.isArray(pkgJson.sideEffects) || !pkgJson.sideEffects.includes('*.css')) {
    errors.push(`sideEffects must include "*.css" (got ${JSON.stringify(pkgJson.sideEffects)})`);
  }

  let packInfo;
  try {
    packInfo = runNpmPackDryRun(packageDir);
  } catch (err) {
    const stderr = err?.stderr ? ` (${String(err.stderr).trim()})` : '';
    errors.push(`npm pack --dry-run --json failed: ${err.message}${stderr}`);
    return {
      name: pkgJson.name ?? `@wasmflow-rs/${dirName}`,
      fileCount: 0,
      unpackedSize: NaN,
      packedSize: NaN,
      cssSummary: 'error',
      errors,
    };
  }

  const packedFiles = new Set((packInfo.files ?? []).map((entry) => entry.path));

  if (!packedFiles.has('README.md')) {
    errors.push('README.md missing from tarball');
  }

  for (const ref of collectManifestReferencedFiles(pkgJson)) {
    if (!packedFiles.has(ref)) {
      errors.push(`manifest-referenced file missing from tarball: ${ref}`);
    }
  }

  if (pkgJson.name === '@wasmflow-rs/system') {
    for (const requiredFile of SYSTEM_REQUIRED_PKG_FILES) {
      if (!packedFiles.has(requiredFile)) {
        errors.push(`required WASM artifact missing from tarball: ${requiredFile}`);
      }
    }
  }

  const cssPaths = [...packedFiles]
    .filter((filePath) => /^dist\/.+\.css$/.test(filePath))
    .sort();

  let totalImports = 0;
  let totalNesting = 0;
  let totalLayers = 0;

  if (cssPaths.length === 0) {
    errors.push('no dist/*.css files present in tarball');
  } else {
    for (const cssRelPath of cssPaths) {
      const cssAbsPath = resolve(packageDir, cssRelPath);
      const cssContent = readFileSync(cssAbsPath, 'utf8');
      const result = inspectCssFlatness(cssContent);
      totalImports += result.imports;
      totalNesting += result.nesting;
      totalLayers += result.layers;
      if (result.imports > 0 || result.nesting > 0 || result.layers > 0) {
        errors.push(
          `${cssRelPath} failed flatness check (@import=${result.imports}, &=${result.nesting}, @layer=${result.layers})`
        );
      }
    }
  }

  return {
    name: pkgJson.name ?? `@wasmflow-rs/${dirName}`,
    fileCount: packInfo.entryCount ?? packedFiles.size,
    unpackedSize: packInfo.unpackedSize ?? NaN,
    packedSize: packInfo.size ?? NaN,
    cssSummary: `${cssPaths.length} css (@import:${totalImports} &:${totalNesting} @layer:${totalLayers})`,
    errors,
  };
}

function verifyRustCrate(crateName) {
  const errors = [];
  let files = [];
  try {
    files = runCargoPackageList(crateName);
    if (files.length === 0) {
      errors.push('cargo package --list returned no files');
    }
    if (!files.includes('Cargo.toml')) {
      errors.push('Cargo.toml missing from cargo package --list');
    }
    if (!files.includes('src/lib.rs')) {
      errors.push('src/lib.rs missing from cargo package --list');
    }
    if (!files.includes('README.md')) {
      errors.push('README.md missing from cargo package --list');
    }
  } catch (err) {
    const stderr = err?.stderr ? ` (${String(err.stderr).trim()})` : '';
    errors.push(`cargo package --list failed: ${err.message}${stderr}`);
  }
  return {
    name: crateName,
    fileCount: files.length,
    unpackedSize: NaN,
    packedSize: NaN,
    cssSummary: 'n/a (rust)',
    errors,
  };
}

function printTable(rows) {
  const headers = ['Package', 'Files', 'Unpacked', 'Packed', 'CSS Check', 'Status'];
  const data = rows.map((row) => [
    row.name,
    String(row.fileCount),
    formatBytes(row.unpackedSize),
    formatBytes(row.packedSize),
    row.cssSummary,
    row.errors.length === 0 ? 'PASS' : 'FAIL',
  ]);
  const widths = headers.map((header, idx) =>
    Math.max(header.length, ...data.map((line) => line[idx].length))
  );
  const formatRow = (cols) => cols.map((col, idx) => col.padEnd(widths[idx])).join(' | ');
  const sep = widths.map((w) => '-'.repeat(w)).join('-+-');

  console.log(formatRow(headers));
  console.log(sep);
  for (const line of data) {
    console.log(formatRow(line));
  }
}

const results = [
  ...NPM_PACKAGES.map((pkg) => verifyNpmPackage(pkg)),
  ...RUST_CRATES.map((crate) => verifyRustCrate(crate)),
];

printTable(results);

const failed = results.filter((row) => row.errors.length > 0);
if (failed.length > 0) {
  console.error('\nVerification failures:');
  for (const row of failed) {
    for (const err of row.errors) {
      console.error(`- ${row.name}: ${err}`);
    }
  }
  process.exit(1);
}

console.log('\nAll npm packages and Rust crates passed verification.');
