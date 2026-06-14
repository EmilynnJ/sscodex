import type { AppStore } from '../store/demoStore';

export class BillingService {
  constructor(private readonly store: AppStore) {}

  async processTick(readingId: number) {
    const tick = await this.store.processReadingTick(readingId);
    if (!tick.ok) {
      await this.store.completeReading(readingId);
      return { ok: false as const, ended: true as const, reason: 'insufficient_balance' as const };
    }

    return { ok: true as const, ended: false as const, billedAmount: tick.billedAmount };
  }
}
