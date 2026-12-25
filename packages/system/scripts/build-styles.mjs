import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkgRoot = resolve(import.meta.dirname, '..');
const srcStylesDir = resolve(pkgRoot, 'src/styles');
const distDir = resolve(pkgRoot, 'dist');

const STYLE_FILES = ['init.css', 'base.css', 'style.css', 'xy-theme.css', 'node-resizer.css'];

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

mkdirSync(distDir, { recursive: true });

for (const fileName of STYLE_FILES) {
  const sourcePath = resolve(srcStylesDir, fileName);
  const content = readFileSync(sourcePath, 'utf8');
  assertFlatCss(content, `packages/system/src/styles/${fileName}`);
  writeFileSync(resolve(distDir, fileName), content.trimEnd() + '\n', 'utf8');
}
