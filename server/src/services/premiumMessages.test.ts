import { describe, expect, it } from 'vitest';
import { createDemoStore } from '../store/demoStore';
import { PremiumMessageService } from './premiumMessageService';

describe('PremiumMessageService', () => {
  it('unlocks a paid reader response when the client has enough funds', async () => {
    const store = createDemoStore();
    const service = new PremiumMessageService(store);
    const message = await store.createPremiumMessage({ clientId: 1, readerId: 2, content: 'Can you follow up?' });
    await service.respond({ readerId: 2, messageId: message.id, content: 'Here is the deeper answer.', price: 750 });

    const unlocked = await service.unlock({ clientId: 1, messageId: message.id });

    expect(unlocked.responseContent).toBe('Here is the deeper answer.');
    expect((await store.getUser(1))?.accountBalance).toBe(4250);
    expect((await store.getUser(2))?.accountBalance).toBe(525);
  });

  it('does not expose a paid response body before unlock', async () => {
    const store = createDemoStore();
    const service = new PremiumMessageService(store);
    const message = await store.createPremiumMessage({ clientId: 1, readerId: 2, content: 'Can you follow up?' });
    await service.respond({ readerId: 2, messageId: message.id, content: 'Paid answer.', price: 750 });

    const summary = await service.listForUser(1);

    expect(summary[0].responseContent).toBeNull();
    expect(summary[0].isLocked).toBe(true);
  });
});
