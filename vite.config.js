import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },

  build: {
    rollupOptions: {
      input: {
        home: resolve(__dirname, 'index.html'),
        resources: resolve(__dirname, 'resources.html'),
        accessibility: resolve(__dirname, 'accessibility.html'),
        part2: resolve(__dirname, 'part2.html'),
        part3: resolve(__dirname, 'part3.html'),
        login: resolve(__dirname, 'login.html'),
        register: resolve(__dirname, 'register.html'),
      },
    },
  },
});
