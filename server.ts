import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './server/app';
import { startScheduledCatalogSync } from './server/catalogSync';

export { createApiApp };

const PORT = Number(process.env.PORT) || 3000;

export async function startServer() {
  const app = createApiApp();

  // Start background catalog sync immediately
  startScheduledCatalogSync();

  const isCompiledBundle =
    path.basename(process.argv[1] || '') === 'server.js' ||
    import.meta.url.endsWith('/server.js');
  const isProduction = process.env.NODE_ENV === 'production' || isCompiledBundle;

  // Frontend middleware / static serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison de L'Original server listening on http://localhost:${PORT}`);
  });
}

const entryArg = path.basename(process.argv[1] || '');
const isDirectServerRun =
  !process.env.VERCEL &&
  !process.env.AWS_LAMBDA_FUNCTION_NAME &&
  (entryArg === 'server.ts' ||
    entryArg === 'server.js' ||
    entryArg === 'server' ||
    import.meta.url.endsWith('/server.js'));

if (isDirectServerRun) {
  void startServer();
}
