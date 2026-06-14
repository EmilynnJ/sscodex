import { describe, expect, it } from 'vitest';
import {
  createForumPostSchema,
  createPremiumResponseSchema,
  createReadingRequestSchema,
  readerPricingSchema
} from './validation';

describe('shared validation schemas', () => {
  it('accepts valid per-minute reader prices in cents', () => {
    expect(
      readerPricingSchema.parse({
        pricingChat: 299,
        pricingVoice: 499,
        pricingVideo: 699
      })
    ).toEqual({ pricingChat: 299, pricingVoice: 499, pricingVideo: 699 });
  });

  it('rejects negative or extreme reader prices', () => {
    expect(() =>
      readerPricingSchema.parse({
        pricingChat: -1,
        pricingVoice: 499,
        pricingVideo: 699
      })
    ).toThrow();
    expect(() =>
      readerPricingSchema.parse({
        pricingChat: 100_001,
        pricingVoice: 499,
        pricingVideo: 699
      })
    ).toThrow();
  });

  it('requires launch-supported reading types only', () => {
    expect(createReadingRequestSchema.parse({ readerId: 1, type: 'video' })).toEqual({
      readerId: 1,
      type: 'video'
    });
    expect(() => createReadingRequestSchema.parse({ readerId: 1, type: 'livestream' })).toThrow();
  });

  it('keeps public forum content bounded and categorized', () => {
    expect(() =>
      createForumPostSchema.parse({
        title: 'A',
        content: 'Short',
        category: 'General'
      })
    ).toThrow();
    expect(
      createForumPostSchema.parse({
        title: 'Welcome to SoulSeer',
        content: 'This is a gentle community introduction.',
        category: 'Announcements'
      }).category
    ).toBe('Announcements');
  });

  it('allows reader premium responses to be free or paid', () => {
    expect(createPremiumResponseSchema.parse({ messageId: 1, content: 'Gladly.', price: 0 }).price).toBe(0);
    expect(createPremiumResponseSchema.parse({ messageId: 1, content: 'Detailed follow-up.', price: 750 }).price).toBe(750);
    expect(() => createPremiumResponseSchema.parse({ messageId: 1, content: 'Bad', price: -1 })).toThrow();
  });
});
