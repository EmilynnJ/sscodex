import { Router } from 'express';
import { canAffordMinimumReading, createReadingRequestSchema, ratingSchema } from '@soulseer/shared';
import { buildAgoraToken } from '../integrations/agora';
import { requireAuth, requireRole } from '../middleware/auth';
import { assertParticipant } from '../services/access';
import { BillingService } from '../services/billingService';
import { BillingScheduler } from '../services/billingScheduler';
import type { AppStore } from '../store/demoStore';

export function readingRoutes(store: AppStore, billing: BillingService, scheduler?: BillingScheduler) {
  const router = Router();

  router.post('/on-demand', requireRole('client'), async (request, response) => {
    const input = createReadingRequestSchema.parse(request.body);
    const reader = await store.getUser(input.readerId);
    if (!reader || reader.role !== 'reader') return response.status(404).json({ error: 'Reader not found' });
    if (!reader.isOnline) return response.status(409).json({ error: 'Reader is not online' });
    if (!canAffordMinimumReading(request.currentUser!.accountBalance)) {
      return response.status(402).json({ error: 'Minimum $5.00 balance required' });
    }
    const pricePerMinute =
      input.type === 'chat' ? reader.pricingChat : input.type === 'voice' ? reader.pricingVoice : reader.pricingVideo;
    const reading = await store.createReading({
      clientId: request.currentUser!.id,
      readerId: reader.id,
      type: input.type,
      pricePerMinute
    });
    response.status(201).json({ reading });
  });

  router.post('/:id/accept', requireRole('reader'), async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || reading.readerId !== request.currentUser!.id) return response.status(404).json({ error: 'Reading not found' });
    response.json({ reading: await store.acceptReading(reading.id) });
  });

  const tokenHandler = async (request: import('express').Request, response: import('express').Response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || !assertParticipant(request.currentUser, reading)) {
      return response.status(404).json({ error: 'Reading not found' });
    }
    response.json(buildAgoraToken(reading.id, request.currentUser!.id));
  };

  router.post('/:id/agora-token', requireAuth, tokenHandler);
  router.post('/:id/agoratoken', requireAuth, tokenHandler);

  router.post('/:id/start', requireAuth, async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || !assertParticipant(request.currentUser, reading)) return response.status(404).json({ error: 'Reading not found' });
    const started = await store.startReading(reading.id);
    scheduler?.start(reading.id);
    response.json({ reading: started });
  });

  router.post('/:id/billing-tick', requireAuth, async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || !assertParticipant(request.currentUser, reading)) return response.status(404).json({ error: 'Reading not found' });
    response.json(await billing.processTick(reading.id));
  });

  router.post('/:id/end', requireAuth, async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || !assertParticipant(request.currentUser, reading)) return response.status(404).json({ error: 'Reading not found' });
    scheduler?.stop(reading.id);
    response.json({ reading: await store.completeReading(reading.id) });
  });

  router.post('/:id/rate', requireRole('client'), async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || reading.clientId !== request.currentUser!.id) return response.status(404).json({ error: 'Reading not found' });
    const input = ratingSchema.parse(request.body);
    response.json({ reading: await store.rateReading(reading.id, input.rating, input.review) });
  });

  router.get('/client', requireRole('client'), async (request, response) => {
    const readings = (await store.listReadings()).filter((reading) => reading.clientId === request.currentUser!.id);
    response.json({ readings });
  });

  router.get('/reader', requireRole('reader'), async (request, response) => {
    const readings = (await store.listReadings()).filter((reading) => reading.readerId === request.currentUser!.id);
    response.json({ readings });
  });

  router.get('/:id', requireAuth, async (request, response) => {
    const reading = await store.getReading(Number(request.params.id));
    if (!reading || !assertParticipant(request.currentUser, reading)) return response.status(404).json({ error: 'Reading not found' });
    response.json({ reading });
  });

  return router;
}
