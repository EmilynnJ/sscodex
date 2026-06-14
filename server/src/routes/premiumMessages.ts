import { Router } from 'express';
import { createPremiumMessageSchema, createPremiumResponseSchema } from '@soulseer/shared';
import { requireAuth, requireRole } from '../middleware/auth';
import { PremiumMessageService } from '../services/premiumMessageService';
import type { AppStore } from '../store/demoStore';

export function premiumMessageRoutes(store: AppStore, service: PremiumMessageService) {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (request, response) => {
    response.json({ messages: await service.listForUser(request.currentUser!.id) });
  });

  router.post('/', requireRole('client'), async (request, response) => {
    const input = createPremiumMessageSchema.parse(request.body);
    response.status(201).json({
      message: await store.createPremiumMessage({
        clientId: request.currentUser!.id,
        readerId: input.readerId,
        content: input.content
      })
    });
  });

  router.post('/responses', requireRole('reader'), async (request, response) => {
    const input = createPremiumResponseSchema.parse(request.body);
    response.status(201).json({
      message: await service.respond({
        readerId: request.currentUser!.id,
        messageId: input.messageId,
        content: input.content,
        price: input.price
      })
    });
  });

  router.post('/:id/unlock', requireRole('client'), async (request, response) => {
    response.json({
      message: await service.unlock({ clientId: request.currentUser!.id, messageId: Number(request.params.id) })
    });
  });

  return router;
}
