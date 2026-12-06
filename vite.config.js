import { defineConfig } from 'vite';

export default defineConfig({
  base: '/anatomy-of-uniqueness/',
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    cssCodeSplit: false,
    emptyOutDir: true,
    target: 'es2020',
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
