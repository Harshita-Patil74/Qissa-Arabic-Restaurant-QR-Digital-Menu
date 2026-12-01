import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    strictPort: true,
    hmr: {
      host: 'localhost',
      port: 3000,
      protocol: 'ws',
    },
    // Proxy /api/public requests to the backend API server
    proxy: {
      '/api/public': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  appType: 'spa',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router')
          ) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/framer-motion/')) return 'motion-vendor';
          if (
            id.includes('node_modules/axios/') ||
            id.includes('node_modules/socket.io-client/') ||
            id.includes('node_modules/engine.io-client/')
          ) {
            return 'network-vendor';
          }
          if (id.includes('node_modules/lucide-react/')) return 'icons-vendor';
        },
      },
    },
  },
});
