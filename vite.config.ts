import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import type { Plugin } from 'vite';

function volungoDevApiPlugin(): Plugin {
  return {
    name: 'volungo-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api')) {
          return next();
        }
        try {
          const mod = await server.ssrLoadModule('/server/app.ts');
          await mod.handleApiRequest(req, res);
        } catch (err) {
          console.error('[volungo-dev-api]', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Внутренняя ошибка сервера разработки' }));
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Load .env / .env.local into server-side process.env for local dev API (never exposed to browser)
  const loaded = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(loaded)) {
    if (process.env[key] === undefined && value !== '') {
      process.env[key] = value;
    }
  }

  return {
    plugins: [react(), volungoDevApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@shared': path.resolve(__dirname, 'shared'),
      },
    },
    server: {
      port: 5173,
      host: '127.0.0.1',
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
