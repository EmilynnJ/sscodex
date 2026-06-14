import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { normalizeCents, readerPricingSchema } from '@soulseer/shared';
import { createAuth0Reader } from '../integrations/auth0Management';
import { createReaderConnectAccount, transferReaderPayout } from '../integrations/stripe';
import { readerImageUpload, uploadReaderImage } from '../integrations/uploads';
import { requireRole } from '../middleware/auth';
import type { AppStore } from '../store/demoStore';

function generateInitialPassword() {
  return `SoulSeer-${randomBytes(9).toString('base64url')}!`;
}

export function adminRoutes(store: AppStore) {
  const router = Router();
  router.use(requireRole('admin'));

  router.get('/users', async (_request, response) => {
    response.json({ users: await store.listUsers() });
  });

  router.post('/readers', readerImageUpload.single('profileImage'), async (request, response) => {
    const pricing = readerPricingSchema.parse(request.body);
    const initialPassword = request.body.initialPassword || generateInitialPassword();
    const auth0 = await createAuth0Reader({
      email: request.body.email,
      fullName: request.body.fullName,
      password: initialPassword
    });
    const connect = await createReaderConnectAccount(request.body.email);
    const profileImage = await uploadReaderImage(request.file);
    const reader = await store.createReader({
      email: request.body.email,
      fullName: request.body.fullName,
      username: request.body.username,
      bio: request.body.bio,
      auth0Id: auth0.auth0Id,
      specialties: typeof request.body.specialties === 'string' ? request.body.specialties.split(',').map((item: string) => item.trim()).filter(Boolean) : request.body.specialties ?? [],
      profileImage: profileImage ?? request.body.profileImage,
      stripeAccountId: connect.accountId,
      ...pricing
    });
    response.status(201).json({ reader, initialPassword, onboardingUrl: connect.onboardingUrl });
  });

  router.patch('/readers/:id', readerImageUpload.single('profileImage'), async (request, response) => {
    const profileImage = await uploadReaderImage(request.file);
    response.json({ reader: await store.updateReader(Number(request.params.id), { ...request.body, profileImage: profileImage ?? request.body.profileImage }) });
  });

  router.get('/readings', async (_request, response) => {
    response.json({ readings: await store.listReadings() });
  });

  router.get('/transactions', async (_request, response) => {
    response.json({ transactions: await store.listTransactions() });
  });

  router.post('/balance-adjust', async (request, response) => {
    const amount = normalizeCents(request.body.amount);
    response.json({ user: await store.adminAdjustBalance(Number(request.body.userId), amount, request.body.reason) });
  });

  router.post('/payouts/:readerId', async (request, response) => {
    const reader = await store.getUser(Number(request.params.readerId));
    if (!reader?.stripeAccountId) return response.status(400).json({ error: 'Reader is missing a Stripe Connect account' });
    if (reader.accountBalance < 1500) return response.status(400).json({ error: 'Reader balance is below payout threshold' });
    const transfer = await transferReaderPayout(reader.stripeAccountId, reader.accountBalance);
    response.json({ reader: await store.payoutReader(Number(request.params.readerId)), transfer });
  });

  router.get('/forum/flagged', async (_request, response) => {
    response.json({ flags: await store.listFlags() });
  });

  return router;
}
