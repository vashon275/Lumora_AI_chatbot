import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isAdminUid, verifyRequestAuth } from './src/server/auth.js';
import { getHealthStatus, handleChatRequest } from './src/server/chatService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json(getHealthStatus());
  });

  app.get('/api/me', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      uid: authResult.uid,
      isAdmin: isAdminUid(authResult.uid),
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const authResult = await verifyRequestAuth(req.headers.authorization);
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const result = await handleChatRequest(req.body, {
      uid: authResult.uid,
      clientIp,
    });
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lumora AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch(() => {
  console.error('Failed to start server.');
  process.exit(1);
});
