import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true, open: false },
  preview: { open: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
