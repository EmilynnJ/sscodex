import { Router } from 'express';
import { readerPricingSchema } from '@soulseer/shared';
import type { AppStore } from '../store/demoStore';
import { requireAuth, requireRole } from '../middleware/auth';

export function readerRoutes(store: AppStore) {
  const router = Router();

  router.get('/', async (_request, response) => {
    const readers = await store.listReaders();
    response.json({ readers: readers.sort((a, b) => Number(b.isOnline) - Number(a.isOnline)) });
  });

  router.get('/online', async (_request, response) => {
    response.json({ readers: await store.listOnlineReaders() });
  });

  router.get('/:id', async (request, response) => {
    const reader = await store.getUser(Number(request.params.id));
    if (!reader || reader.role !== 'reader') return response.status(404).json({ error: 'Reader not found' });
    return response.json({ reader });
  });

  router.patch('/status', requireRole('reader'), async (request, response) => {
    const updated = await store.setReaderOnline(request.currentUser!.id, Boolean(request.body.isOnline));
    response.json({ reader: updated });
  });

  router.patch('/pricing', requireRole('reader'), async (request, response) => {
    const pricing = readerPricingSchema.parse(request.body);
    const updated = await store.updateReader(request.currentUser!.id, pricing);
    response.json({ reader: updated });
  });

  router.patch('/profile', requireAuth, requireRole('reader'), async (request, response) => {
    const updated = await store.updateReader(request.currentUser!.id, {
      bio: request.body.bio,
      specialties: request.body.specialties
    });
    response.json({ reader: updated });
  });

  return router;
}
