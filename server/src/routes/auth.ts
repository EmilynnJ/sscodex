import { Router } from 'express';
import { z } from 'zod';
import type { AppStore } from '../store/demoStore';
import { requireAuth } from '../middleware/auth';

export function authRoutes(store: AppStore) {
  const router = Router();

  router.post('/sync', async (request, response) => {
    const body = z
      .object({
        auth0Id: z.string().min(3),
        email: z.string().email(),
        fullName: z.string().min(1),
        username: z.string().optional()
      })
      .parse(request.body);
    const user = await store.createOrSyncUser(body);
    response.status(201).json({ user });
  });

  router.get('/me', requireAuth, (request, response) => {
    response.json({ user: request.currentUser });
  });

  return router;
}
