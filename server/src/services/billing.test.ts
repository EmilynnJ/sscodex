import { describe, expect, it } from 'vitest';
import { createDemoStore } from '../store/demoStore';
import { BillingService } from './billingService';

describe('BillingService', () => {
  it('deducts one minute from the client and credits the reader share atomically', async () => {
    const store = createDemoStore();
    const service = new BillingService(store);
    const reading = await store.createReading({ clientId: 1, readerId: 2, type: 'chat', pricePerMinute: 499 });

    const result = await service.processTick(reading.id);

    expect(result).toEqual({ ok: true, ended: false, billedAmount: 499 });
    expect((await store.getUser(1))?.accountBalance).toBe(4501);
    expect((await store.getUser(2))?.accountBalance).toBe(349);
    expect((await store.getReading(reading.id))?.duration).toBe(1);
  });

  it('ends the reading instead of overdrafting a client', async () => {
    const store = createDemoStore({ clientBalance: 100 });
    const service = new BillingService(store);
    const reading = await store.createReading({ clientId: 1, readerId: 2, type: 'video', pricePerMinute: 699 });

    const result = await service.processTick(reading.id);

    expect(result).toEqual({ ok: false, ended: true, reason: 'insufficient_balance' });
    expect((await store.getReading(reading.id))?.status).toBe('completed');
    expect((await store.getUser(1))?.accountBalance).toBe(100);
  });
});
