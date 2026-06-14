import { Router } from 'express';
import { createForumCommentSchema, createForumPostSchema, flagContentSchema } from '@soulseer/shared';
import { requireAuth, requireRole } from '../middleware/auth';
import type { AppStore } from '../store/demoStore';

export function forumRoutes(store: AppStore) {
  const router = Router();

  router.get('/posts', async (request, response) => {
    response.json({ posts: await store.listPosts(Number(request.query.page ?? 1)) });
  });

  router.post('/posts', requireAuth, async (request, response) => {
    const input = createForumPostSchema.parse(request.body);
    if (input.category === 'Announcements' && request.currentUser!.role !== 'admin') {
      return response.status(403).json({ error: 'Only admins can create announcements' });
    }
    response.status(201).json({ post: await store.createPost({ userId: request.currentUser!.id, ...input }) });
  });

  router.get('/posts/:id', async (request, response) => {
    const post = await store.getPost(Number(request.params.id));
    if (!post) return response.status(404).json({ error: 'Post not found' });
    return response.json({ post });
  });

  router.post('/posts/:id/comments', requireAuth, async (request, response) => {
    const input = createForumCommentSchema.parse(request.body);
    response.status(201).json({
      comment: await store.createComment({
        postId: Number(request.params.id),
        userId: request.currentUser!.id,
        content: input.content
      })
    });
  });

  router.post('/posts/:id/flag', requireAuth, async (request, response) => {
    const input = flagContentSchema.parse(request.body);
    response.status(201).json({
      flag: await store.flagContent({ postId: Number(request.params.id), reporterId: request.currentUser!.id, reason: input.reason })
    });
  });

  router.delete('/posts/:id', requireRole('admin'), async (request, response) => {
    await store.deletePost(Number(request.params.id));
    response.status(204).send();
  });

  router.delete('/comments/:id', requireRole('admin'), async (request, response) => {
    await store.deleteComment(Number(request.params.id));
    response.status(204).send();
  });

  return router;
}
