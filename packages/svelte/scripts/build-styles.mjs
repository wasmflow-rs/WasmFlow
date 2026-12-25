import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pkgRoot = resolve(import.meta.dirname, '..');
const systemStylesDir = resolve(pkgRoot, '../system/src/styles');
const distDir = resolve(pkgRoot, 'dist');

mkdirSync(distDir, { recursive: true });

const read = (name) => readFileSync(resolve(systemStylesDir, name), 'utf8').trim();

const svelteBaseExtras = `
.wasm-flow__edge-label {
  text-align: center;
  position: absolute;
}

.wasm-flow__container {
  user-select: none;
}
`.trim();

const svelteStyleExtras = `
.wasm-flow__edge-label {
  text-align: center;
  position: absolute;
  padding: 2px;
  font-size: 10px;
  color: var(--xy-edge-label-color, var(--xy-edge-label-color-default));
  background: var(--xy-edge-label-background-color, var(--xy-edge-label-background-color-default));
}

.wasm-flow__container {
  user-select: none;
}
`.trim();

const svelteThemeExtras = `
:root,
.wasm-flow {
  --xy-theme-primary: #ff4000;
  --xy-theme-selected: #ff4000;
}

.wasm-flow__edge-label {
  padding: 2px;
  font-size: 10px;
  color: var(--xy-edge-label-color, var(--xy-edge-label-color-default));
  background: var(--xy-edge-label-background-color, var(--xy-edge-label-background-color-default));
}
`.trim();

const baseCss = [read('init.css'), read('base.css'), read('node-resizer.css'), svelteBaseExtras].join('\n\n') + '\n';
const styleCss = [read('init.css'), read('style.css'), read('node-resizer.css'), svelteStyleExtras].join('\n\n') + '\n';
const xyThemeCss = [baseCss.trim(), read('xy-theme.css'), svelteThemeExtras].join('\n\n') + '\n';

writeFileSync(resolve(distDir, 'base.css'), baseCss, 'utf8');
writeFileSync(resolve(distDir, 'style.css'), styleCss, 'utf8');
writeFileSync(resolve(distDir, 'xy-theme.css'), xyThemeCss, 'utf8');
