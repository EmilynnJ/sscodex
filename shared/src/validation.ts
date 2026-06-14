import { z } from 'zod';
import { forumCategories, readingTypes } from './constants';

const centsSchema = z.number().int().min(0).max(100_000);
const htmlStrippedText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !/[<>]/.test(value), 'HTML is not allowed');

export const readerPricingSchema = z.object({
  pricingChat: centsSchema,
  pricingVoice: centsSchema,
  pricingVideo: centsSchema
});

export const createReadingRequestSchema = z.object({
  readerId: z.number().int().positive(),
  type: z.enum(readingTypes)
});

export const ratingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  review: htmlStrippedText(0, 2000).optional().or(z.literal(''))
});

export const createForumPostSchema = z.object({
  title: htmlStrippedText(3, 120),
  content: htmlStrippedText(10, 8000),
  category: z.enum(forumCategories)
});

export const createForumCommentSchema = z.object({
  content: htmlStrippedText(2, 4000)
});

export const flagContentSchema = z.object({
  reason: htmlStrippedText(3, 500)
});

export const createPremiumMessageSchema = z.object({
  readerId: z.number().int().positive(),
  content: htmlStrippedText(2, 4000)
});

export const createPremiumResponseSchema = z.object({
  messageId: z.number().int().positive(),
  content: htmlStrippedText(2, 4000),
  price: z.number().int().min(0).max(50_000)
});

export type ReaderPricingInput = z.infer<typeof readerPricingSchema>;
export type CreateReadingRequestInput = z.infer<typeof createReadingRequestSchema>;
export type CreateForumPostInput = z.infer<typeof createForumPostSchema>;
export type CreatePremiumMessageInput = z.infer<typeof createPremiumMessageSchema>;
export type CreatePremiumResponseInput = z.infer<typeof createPremiumResponseSchema>;
