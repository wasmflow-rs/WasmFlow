import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  optimizeDeps: {
    exclude: ['@wasmflow-rs/system'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/svelte')) {
            return 'svelte-vendor';
          }
          if (id.includes('/packages/system/') || id.includes('/packages/svelte/')) {
            return 'wasmflow';
          }
          if (id.includes('/src/examples/core/')) {
            return 'examples-core';
          }
          if (id.includes('/src/examples/edges/')) {
            return 'examples-edges';
          }
          if (id.includes('/src/examples/nodes/')) {
            return 'examples-nodes';
          }
          if (id.includes('/src/examples/interactions/')) {
            return 'examples-interactions';
          }
          if (id.includes('/src/examples/hooks/')) {
            return 'examples-hooks';
          }
          if (id.includes('/src/examples/advanced/')) {
            return 'examples-advanced';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    fs: {
      allow: ['../..'],
    },
  },
});
