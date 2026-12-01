import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 4000,
    host: true,
    strictPort: true,
    configureServer: (server) => {
      server.middlewares.use((req, res, next) => {
        if (
          req.url.startsWith('/api/') ||
          req.url.startsWith('/uploads') ||
          req.url.startsWith('/src/') ||
          req.url.startsWith('/@') ||
          req.url.includes('.')
        ) {
          return next();
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html');
        res.end(fs.createReadStream(path.resolve('index.html')));
      });
    },
  },
});
