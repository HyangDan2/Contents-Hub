import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static SPA published under https://hyangdan2.github.io/Contents-Hub/ .
// HashRouter keeps deep links working on Pages without a rewrite rule.
export default defineConfig({
  base: '/Contents-Hub/',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsDir: 'assets',
  },
  server: {
    port: 5180,
    strictPort: true,
  },
  preview: {
    port: 5181,
    strictPort: true,
  },
});
