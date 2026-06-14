import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar
} from 'drizzle-orm/pg-core';
import { forumCategories, paymentStatuses, readingStatuses, readingTypes, transactionTypes, userRoles } from './constants';

export const roleEnum = pgEnum('role', userRoles);
export const readingTypeEnum = pgEnum('reading_type', readingTypes);
export const readingStatusEnum = pgEnum('reading_status', readingStatuses);
export const paymentStatusEnum = pgEnum('payment_status', paymentStatuses);
export const transactionTypeEnum = pgEnum('transaction_type', transactionTypes);
export const forumCategoryEnum = pgEnum('forum_category', forumCategories);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  auth0Id: varchar('auth0_id', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  username: varchar('username', { length: 80 }).notNull().unique(),
  fullName: varchar('full_name', { length: 160 }).notNull(),
  role: roleEnum('role').notNull().default('client'),
  bio: text('bio'),
  specialties: text('specialties').array(),
  profileImage: text('profile_image'),
  pricingChat: integer('pricing_chat').notNull().default(299),
  pricingVoice: integer('pricing_voice').notNull().default(499),
  pricingVideo: integer('pricing_video').notNull().default(699),
  accountBalance: integer('account_balance').notNull().default(0),
  isOnline: boolean('is_online').notNull().default(false),
  stripeAccountId: varchar('stripe_account_id', { length: 255 }),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const readings = pgTable('readings', {
  id: serial('id').primaryKey(),
  readerId: integer('reader_id').references(() => users.id).notNull(),
  clientId: integer('client_id').references(() => users.id).notNull(),
  type: readingTypeEnum('type').notNull(),
  status: readingStatusEnum('status').notNull().default('pending'),
  pricePerMinute: integer('price_per_minute').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  duration: integer('duration').notNull().default(0),
  totalPrice: integer('total_price').notNull().default(0),
  paymentStatus: paymentStatusEnum('payment_status').notNull().default('pending'),
  chatTranscript: jsonb('chat_transcript').$type<Array<{ senderId: number; content: string; sentAt: string }>>(),
  rating: integer('rating'),
  review: text('review'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  type: transactionTypeEnum('type').notNull(),
  amount: integer('amount').notNull(),
  balanceBefore: integer('balance_before').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  readingId: integer('reading_id').references(() => readings.id),
  stripeId: varchar('stripe_id', { length: 255 }),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const forumPosts = pgTable('forum_posts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: varchar('title', { length: 120 }).notNull(),
  content: text('content').notNull(),
  category: forumCategoryEnum('category').notNull(),
  flagCount: integer('flag_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const forumComments = pgTable('forum_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').references(() => forumPosts.id).notNull(),
  userId: integer('user_id').references(() => users.id).notNull(),
  content: text('content').notNull(),
  flagCount: integer('flag_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const forumFlags = pgTable('forum_flags', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').references(() => forumPosts.id),
  commentId: integer('comment_id').references(() => forumComments.id),
  reporterId: integer('reporter_id').references(() => users.id).notNull(),
  reason: varchar('reason', { length: 500 }).notNull(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const premiumMessages = pgTable('premium_messages', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').references(() => users.id).notNull(),
  readerId: integer('reader_id').references(() => users.id).notNull(),
  content: text('content').notNull(),
  responseContent: text('response_content'),
  responsePrice: integer('response_price').notNull().default(0),
  unlockedAt: timestamp('unlocked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export type UserRole = (typeof userRoles)[number];
export type ReadingType = (typeof readingTypes)[number];
export type ForumCategory = (typeof forumCategories)[number];
