import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const pkgRoot = resolve(import.meta.dirname, '..');
const srcStylesDir = resolve(pkgRoot, 'src/styles');
const systemStylesDir = resolve(pkgRoot, '../system/src/styles');
const distDir = resolve(pkgRoot, 'dist');

const ENTRY_FILES = ['base.css', 'style.css', 'xy-theme.css'];
const IMPORT_LINE_RE = /^\s*@import\s+(?:url\(\s*)?(['"])([^'"]+)\1\s*\)?\s*;\s*$/;

function assertFlatCss(css, label) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@import\b/i.test(withoutComments)) {
    throw new Error(`${label} contains disallowed @import directive`);
  }
  if (/@layer\b/i.test(withoutComments)) {
    throw new Error(`${label} contains disallowed @layer rule`);
  }
  const withoutStrings = withoutComments
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/url\([^)]*\)/gi, 'url()');
  if (withoutStrings.includes('&')) {
    throw new Error(`${label} contains disallowed '&' CSS nesting selector`);
  }
}

function resolveImportPath(specifier, fromFile) {
  if (specifier.startsWith('@wasmflow-rs/system/styles/')) {
    const rel = specifier.slice('@wasmflow-rs/system/styles/'.length);
    return resolve(systemStylesDir, rel);
  }
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return resolve(dirname(fromFile), specifier);
  }
  throw new Error(`Unsupported @import "${specifier}" in ${fromFile}`);
}

function bundleCssFile(filePath, stack = []) {
  const normalized = resolve(filePath);
  if (stack.includes(normalized)) {
    throw new Error(`Circular CSS @import detected: ${[...stack, normalized].join(' -> ')}`);
  }

  const nextStack = [...stack, normalized];
  const raw = readFileSync(normalized, 'utf8');
  const lines = raw.split(/\r?\n/);
  const chunks = [];
  let pendingLines = [];

  const flushPending = () => {
    const block = pendingLines.join('\n').trim();
    if (block.length > 0) {
      chunks.push(block);
    }
    pendingLines = [];
  };

  for (const line of lines) {
    const match = line.match(IMPORT_LINE_RE);
    if (match) {
      flushPending();
      const targetPath = resolveImportPath(match[2], normalized);
      chunks.push(bundleCssFile(targetPath, nextStack));
    } else {
      pendingLines.push(line);
    }
  }
  flushPending();

  return chunks.join('\n\n');
}

mkdirSync(distDir, { recursive: true });

for (const fileName of ENTRY_FILES) {
  const entryPath = resolve(srcStylesDir, fileName);
  const bundled = bundleCssFile(entryPath) + '\n';
  assertFlatCss(bundled, `packages/react/dist/${fileName}`);
  writeFileSync(resolve(distDir, fileName), bundled, 'utf8');
}
