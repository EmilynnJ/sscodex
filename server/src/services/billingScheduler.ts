import { logger } from '../logger';
import type { BillingService } from './billingService';

export class BillingScheduler {
  private readonly timers = new Map<number, NodeJS.Timeout>();

  constructor(private readonly billing: BillingService) {}

  start(readingId: number) {
    if (this.timers.has(readingId)) return;
    const timer = setInterval(() => {
      this.billing.processTick(readingId).then((result) => {
        if (result.ended) this.stop(readingId);
      }).catch((error: Error) => {
        logger.error({ readingId, error: error.message }, 'Billing tick failed');
      });
    }, 60_000);
    timer.unref();
    this.timers.set(readingId, timer);
  }

  stop(readingId: number) {
    const timer = this.timers.get(readingId);
    if (timer) clearInterval(timer);
    this.timers.delete(readingId);
  }

  isRunning(readingId: number) {
    return this.timers.has(readingId);
  }
}
