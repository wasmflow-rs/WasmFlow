import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@wasmflow-rs/system'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react-vendor';
          }
          if (id.includes('/packages/system/') || id.includes('/packages/react/')) {
            return 'wasmflow';
          }
          if (id.includes('/src/examples/part1/')) {
            return 'examples-part1';
          }
          if (id.includes('/src/examples/part2/')) {
            return 'examples-part2';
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
