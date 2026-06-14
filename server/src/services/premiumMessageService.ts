import type { AppStore } from '../store/demoStore';

export class PremiumMessageService {
  constructor(private readonly store: AppStore) {}

  async listForUser(userId: number) {
    const messages = await this.store.listPremiumMessagesForUser(userId);
    return messages.map((message) => ({
      ...message,
      isLocked: message.responsePrice > 0 && !message.unlockedAt,
      responseContent: message.responsePrice > 0 && !message.unlockedAt ? null : message.responseContent
    }));
  }

  async respond(input: { readerId: number; messageId: number; content: string; price: number }) {
    const message = await this.store.getPremiumMessage(input.messageId);
    if (!message || message.readerId !== input.readerId) {
      throw new Error('Message not found');
    }

    return this.store.respondToPremiumMessage(input.messageId, {
      responseContent: input.content,
      responsePrice: input.price
    });
  }

  async unlock(input: { clientId: number; messageId: number }) {
    const message = await this.store.getPremiumMessage(input.messageId);
    if (!message || message.clientId !== input.clientId) {
      throw new Error('Message not found');
    }

    return this.store.unlockPremiumMessage(input.messageId);
  }
}
