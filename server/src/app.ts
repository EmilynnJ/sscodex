import 'express-async-errors';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { assertProductionEnv, env } from './config/env';
import { logger } from './logger';
import { attachCurrentUser, jwtMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errors';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { forumRoutes } from './routes/forum';
import { paymentRoutes, stripeWebhookRoute } from './routes/payments';
import { premiumMessageRoutes } from './routes/premiumMessages';
import { readerRoutes } from './routes/readers';
import { readingRoutes } from './routes/readings';
import { BillingService } from './services/billingService';
import { BillingScheduler } from './services/billingScheduler';
import { PremiumMessageService } from './services/premiumMessageService';
import { createStore } from './store';

export function createApp() {
  assertProductionEnv();
  const store = createStore();
  const billing = new BillingService(store);
  const billingScheduler = new BillingScheduler(billing);
  const premiumMessages = new PremiumMessageService(store);
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
  app.use(pinoHttp({ logger }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.post('/api/webhooks/stripe', ...stripeWebhookRoute(store));
  app.use(express.json({ limit: '1mb' }));
  app.use(jwtMiddleware());
  app.use(attachCurrentUser(store));

  app.get('/api/health', (_request, response) => response.json({ ok: true }));
  app.get('/api/config/public', (_request, response) =>
    response.json({
      facebookGroupUrl: env.FACEBOOK_GROUP_URL,
      discordInviteUrl: env.DISCORD_INVITE_URL,
      stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? ''
    })
  );
  app.use('/api/auth', authRoutes(store));
  app.use('/api/readers', readerRoutes(store));
  app.use('/api/readings', readingRoutes(store, billing, billingScheduler));
  app.use('/api/payments', paymentRoutes(store));
  app.get('/api/transactions', async (request, response, next) => {
    try {
      if (!request.currentUser) return response.status(401).json({ error: 'Authentication required' });
      return response.json({ transactions: await store.listTransactions(request.currentUser.id) });
    } catch (error) {
      return next(error);
    }
  });
  app.get('/api/user/balance', async (request, response) => {
    if (!request.currentUser) return response.status(401).json({ error: 'Authentication required' });
    return response.json({ accountBalance: request.currentUser.accountBalance });
  });
  app.use('/api/forum', forumRoutes(store));
  app.use('/api/admin', adminRoutes(store));
  app.use('/api/premium-messages', premiumMessageRoutes(store, premiumMessages));

  app.use((_request, response) => response.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
