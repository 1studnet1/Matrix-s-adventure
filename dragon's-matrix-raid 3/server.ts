import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import {
  claimDeveloperPasscode,
  getDevAuthStatus,
  getDevTelemetry,
  loginDeveloper,
  verifyBearerToken,
} from './server/devTelemetry';
import { attachWebSocketHandlers, searchPublicRooms } from './server/gameServer';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Searchable rooms endpoint (never returns private rooms)
  app.get('/api/rooms', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ rooms: searchPublicRooms(query) });
  });

  // Private Developer Telemetry & Auth endpoints
  app.get('/api/dev/status', (_req, res) => {
    res.json(getDevAuthStatus());
  });

  app.post('/api/dev/claim', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimDeveloperPasscode(passcode);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post('/api/dev/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = loginDeveloper(passcode);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.get('/api/dev/telemetry', (req, res) => {
    if (!verifyBearerToken(req.headers.authorization)) {
      res.status(401).json({ error: 'Developer authentication required.' });
      return;
    }
    res.json({ events: getDevTelemetry() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  attachWebSocketHandlers(wss);

  // Mount Vite in dev, or serve static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: { server },
        ws: { server, path: '/vite-hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else if (process.env.NODE_ENV === 'production') {
      socket.destroy();
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dragon's Matrix Raid server listening on port ${PORT}`);
  });
}

startServer();
