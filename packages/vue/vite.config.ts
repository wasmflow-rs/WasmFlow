import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

function copyStylesPlugin() {
  return {
    name: 'wasmflow-vue-copy-styles',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const srcStylesDir = resolve(import.meta.dirname, 'src/styles');
      mkdirSync(distDir, { recursive: true });
      for (const file of ['base.css', 'style.css', 'xy-theme.css']) {
        copyFileSync(resolve(srcStylesDir, file), resolve(distDir, file));
      }
    },
  };
}

export default defineConfig({
  plugins: [vue(), copyStylesPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.mjs',
    },
    rollupOptions: {
      external: ['vue', '@vue/reactivity', '@wasmflow-rs/system'],
    },
  },
});
