import express, { Router } from 'express';
import { assertTopUpAmount, normalizeCents } from '@soulseer/shared';
import { env } from '../config/env';
import { createTopUpIntent, stripe } from '../integrations/stripe';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../store/demoStore';

export function paymentRoutes(store: AppStore) {
  const router = Router();

  const createIntent = async (request: express.Request, response: express.Response) => {
    const amount = normalizeCents(request.body.amount);
    const validation = assertTopUpAmount(amount);
    if (!validation.ok) return response.status(400).json({ error: validation.message });
    response.status(201).json({ intent: await createTopUpIntent(request.currentUser!.id, amount) });
  };

  router.post('/create-intent', requireAuth, createIntent);
  router.post('/createintent', requireAuth, createIntent);

  router.get('/transactions', requireAuth, async (request, response) => {
    response.json({ transactions: await store.listTransactions(request.currentUser!.id) });
  });

  return router;
}

export function stripeWebhookRoute(store: AppStore) {
  return [
    express.raw({ type: 'application/json' }),
    async (request: express.Request, response: express.Response) => {
      if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
        return response.json({ received: true, demo: true });
      }
      const signature = request.header('stripe-signature');
      if (!signature) return response.status(400).json({ error: 'Missing Stripe signature' });
      const event = stripe.webhooks.constructEvent(request.body, signature, env.STRIPE_WEBHOOK_SECRET);
      if (event.type === 'payment_intent.succeeded') {
        const intent = event.data.object;
        const userId = Number(intent.metadata.userId);
        await store.creditBalance(userId, intent.amount_received, `Stripe top-up ${intent.id}`, 'top_up');
      }
      return response.json({ received: true });
    }
  ] as const;
}
