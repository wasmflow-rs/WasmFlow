import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  optimizeDeps: {
    exclude: ['@wasmflow-rs/system'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@vue/') || id.includes('node_modules/vue/')) {
            return 'vue-vendor';
          }
          if (id.includes('/packages/system/') || id.includes('/packages/vue/')) {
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
