import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './logger';

const app = createApp();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'connected', message: 'SoulSeer realtime notifications ready' }));
});

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'SoulSeer API listening');
});
