import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createStore } from './store';

describe('SoulSeer API app', () => {
  const app = createApp();

  it('serves online readers publicly', async () => {
    const response = await request(app).get('/api/readers/online').expect(200);

    expect(response.body.readers).toHaveLength(1);
    expect(response.body.readers[0]).toMatchObject({ role: 'reader', isOnline: true });
  });

  it('requires authentication for protected routes', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('exposes the canonical hyphenated Agora token route', async () => {
    const create = await request(app)
      .post('/api/readings/on-demand')
      .set('x-demo-user-id', '1')
      .send({ readerId: 2, type: 'chat' })
      .expect(201);

    await request(app)
      .post(`/api/readings/${create.body.reading.id}/agora-token`)
      .set('x-demo-user-id', '1')
      .expect(200);
  });

  it('also supports the build-guide agoratoken alias', async () => {
    const create = await request(app)
      .post('/api/readings/on-demand')
      .set('x-demo-user-id', '1')
      .send({ readerId: 2, type: 'chat' })
      .expect(201);

    await request(app)
      .post(`/api/readings/${create.body.reading.id}/agoratoken`)
      .set('x-demo-user-id', '1')
      .expect(200);
  });

  it('exposes balance and transaction routes at the build-guide paths', async () => {
    await request(app).get('/api/user/balance').set('x-demo-user-id', '1').expect(200);
    await request(app).get('/api/transactions').set('x-demo-user-id', '1').expect(200);
    await request(app).post('/api/payments/createintent').set('x-demo-user-id', '1').send({ amount: 1000 }).expect(201);
  });

  it('does not scaffold deferred launch routes', async () => {
    await request(app).get('/shop').expect(404);
    await request(app).get('/live').expect(404);
    await request(app).get('/messages').expect(404);
    await request(app).get('/gifts').expect(404);
  });
});

describe('store selection', () => {
  it('refuses production startup without DATABASE_URL', () => {
    expect(() => createStore({ nodeEnv: 'production', databaseUrl: null })).toThrow('DATABASE_URL is required in production');
  });
});
