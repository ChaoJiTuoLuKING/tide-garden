import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5180 },
  preview: { host: '127.0.0.1', port: 6180 },
  build: { target: 'es2022', license: { fileName: 'THIRD-PARTY-LICENSES.md' } },
});
