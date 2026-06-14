import { neon } from '@neondatabase/serverless';
import { calculateBillingSplit, forumComments, forumFlags, forumPosts, premiumMessages, readings, transactions, users } from '@soulseer/shared';
import { and, desc, eq, or, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/neon-http';
import type {
  AppUser,
  ForumComment,
  ForumFlag,
  ForumPost,
  PremiumMessage,
  PremiumMessageCreateInput,
  Reading,
  ReadingCreateInput,
  Transaction
} from '../types';

function iso(value: Date | string | null | undefined) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function user(row: typeof users.$inferSelect): AppUser {
  return {
    ...row,
    bio: row.bio ?? undefined,
    specialties: row.specialties ?? [],
    profileImage: row.profileImage ?? undefined,
    stripeAccountId: row.stripeAccountId ?? undefined,
    stripeCustomerId: row.stripeCustomerId ?? undefined,
    createdAt: iso(row.createdAt)!
  };
}

function reading(row: typeof readings.$inferSelect): Reading {
  return {
    ...row,
    startedAt: iso(row.startedAt),
    completedAt: iso(row.completedAt),
    createdAt: iso(row.createdAt)!,
    chatTranscript: row.chatTranscript ?? [],
    rating: row.rating ?? null,
    review: row.review ?? null
  };
}

function transaction(row: typeof transactions.$inferSelect): Transaction {
  return {
    ...row,
    readingId: row.readingId ?? undefined,
    stripeId: row.stripeId ?? undefined,
    note: row.note ?? undefined,
    createdAt: iso(row.createdAt)!
  };
}

function post(row: typeof forumPosts.$inferSelect): ForumPost {
  return { ...row, createdAt: iso(row.createdAt)! };
}

function comment(row: typeof forumComments.$inferSelect): ForumComment {
  return { ...row, createdAt: iso(row.createdAt)! };
}

function flag(row: typeof forumFlags.$inferSelect): ForumFlag {
  return {
    ...row,
    postId: row.postId ?? undefined,
    commentId: row.commentId ?? undefined,
    reviewedAt: iso(row.reviewedAt),
    createdAt: iso(row.createdAt)!
  };
}

function premium(row: typeof premiumMessages.$inferSelect): PremiumMessage {
  return {
    ...row,
    responseContent: row.responseContent ?? null,
    unlockedAt: iso(row.unlockedAt),
    createdAt: iso(row.createdAt)!
  };
}

export function createDrizzleStore(databaseUrl: string) {
  const db = drizzle(neon(databaseUrl));

  return {
    async listUsers() {
      return (await db.select().from(users).orderBy(desc(users.createdAt))).map(user);
    },
    async listReaders() {
      return (await db.select().from(users).where(eq(users.role, 'reader')).orderBy(desc(users.isOnline), desc(users.createdAt))).map(user);
    },
    async listOnlineReaders() {
      return (await db.select().from(users).where(and(eq(users.role, 'reader'), eq(users.isOnline, true))).orderBy(desc(users.createdAt))).map(user);
    },
    async getUser(id: number) {
      const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return row ? user(row) : null;
    },
    async getUserByAuth0Id(auth0Id: string) {
      const [row] = await db.select().from(users).where(eq(users.auth0Id, auth0Id)).limit(1);
      return row ? user(row) : null;
    },
    async createOrSyncUser(input: { auth0Id: string; email: string; fullName: string; username?: string }) {
      const existing = await this.getUserByAuth0Id(input.auth0Id);
      if (existing) return existing;
      const [row] = await db
        .insert(users)
        .values({
          auth0Id: input.auth0Id,
          email: input.email,
          username: input.username ?? input.email.split('@')[0],
          fullName: input.fullName,
          role: 'client',
          specialties: []
        })
        .returning();
      return user(row);
    },
    async createReader(input: Partial<AppUser> & { email: string; fullName: string; username: string }) {
      const [row] = await db
        .insert(users)
        .values({
          auth0Id: input.auth0Id ?? `auth0|pending-reader-${Date.now()}`,
          email: input.email,
          username: input.username,
          fullName: input.fullName,
          role: 'reader',
          bio: input.bio,
          specialties: input.specialties ?? [],
          profileImage: input.profileImage,
          pricingChat: input.pricingChat ?? 299,
          pricingVoice: input.pricingVoice ?? 499,
          pricingVideo: input.pricingVideo ?? 699,
          stripeAccountId: input.stripeAccountId
        })
        .returning();
      return user(row);
    },
    async updateReader(id: number, input: Partial<AppUser>) {
      const patch = {
        email: input.email,
        username: input.username,
        fullName: input.fullName,
        bio: input.bio,
        specialties: input.specialties,
        profileImage: input.profileImage,
        pricingChat: input.pricingChat,
        pricingVoice: input.pricingVoice,
        pricingVideo: input.pricingVideo,
        isOnline: input.isOnline,
        stripeAccountId: input.stripeAccountId,
        stripeCustomerId: input.stripeCustomerId
      };
      const [row] = await db.update(users).set(patch).where(and(eq(users.id, id), eq(users.role, 'reader'))).returning();
      return row ? user(row) : null;
    },
    async setReaderOnline(id: number, isOnline: boolean) {
      const [row] = await db.update(users).set({ isOnline }).where(and(eq(users.id, id), eq(users.role, 'reader'))).returning();
      return row ? user(row) : null;
    },
    async createReading(input: ReadingCreateInput) {
      const [row] = await db.insert(readings).values(input).returning();
      return reading(row);
    },
    async getReading(id: number) {
      const [row] = await db.select().from(readings).where(eq(readings.id, id)).limit(1);
      return row ? reading(row) : null;
    },
    async listReadings() {
      return (await db.select().from(readings).orderBy(desc(readings.createdAt))).map(reading);
    },
    async acceptReading(id: number) {
      const [row] = await db.update(readings).set({ status: 'accepted' }).where(eq(readings.id, id)).returning();
      return row ? reading(row) : null;
    },
    async startReading(id: number) {
      const [row] = await db
        .update(readings)
        .set({ status: 'in_progress', startedAt: new Date() })
        .where(and(eq(readings.id, id), or(eq(readings.status, 'accepted'), eq(readings.status, 'pending'))))
        .returning();
      return row ? reading(row) : null;
    },
    async completeReading(id: number) {
      const [row] = await db
        .update(readings)
        .set({ status: 'completed', completedAt: new Date(), paymentStatus: 'paid' })
        .where(eq(readings.id, id))
        .returning();
      return row ? reading(row) : null;
    },
    async rateReading(id: number, rating: number, review?: string) {
      const [row] = await db.update(readings).set({ rating, review }).where(eq(readings.id, id)).returning();
      return row ? reading(row) : null;
    },
    async processReadingTick(id: number) {
      return db.transaction(async (tx) => {
        const [current] = await tx.select().from(readings).where(eq(readings.id, id)).limit(1);
        if (!current || current.status === 'completed' || current.status === 'cancelled') throw new Error('Reading not billable');
        const [clientBefore] = await tx.select().from(users).where(eq(users.id, current.clientId)).limit(1);
        const [readerBefore] = await tx.select().from(users).where(eq(users.id, current.readerId)).limit(1);
        if (!clientBefore || !readerBefore) throw new Error('Participant not found');
        if (clientBefore.accountBalance < current.pricePerMinute) return { ok: false as const };

        const split = calculateBillingSplit(current.pricePerMinute);
        const [clientAfter] = await tx
          .update(users)
          .set({ accountBalance: sql`${users.accountBalance} - ${current.pricePerMinute}` })
          .where(and(eq(users.id, current.clientId), sql`${users.accountBalance} >= ${current.pricePerMinute}`))
          .returning();
        if (!clientAfter) return { ok: false as const };
        const [readerAfter] = await tx
          .update(users)
          .set({ accountBalance: sql`${users.accountBalance} + ${split.readerShare}` })
          .where(eq(users.id, current.readerId))
          .returning();
        await tx.insert(transactions).values([
          {
            userId: current.clientId,
            type: 'reading_charge',
            amount: -current.pricePerMinute,
            balanceBefore: clientBefore.accountBalance,
            balanceAfter: clientAfter.accountBalance,
            readingId: current.id,
            note: 'Reading minute billed'
          },
          {
            userId: current.readerId,
            type: 'reader_credit',
            amount: split.readerShare,
            balanceBefore: readerBefore.accountBalance,
            balanceAfter: readerAfter.accountBalance,
            readingId: current.id,
            note: 'Reader share credited'
          }
        ]);
        await tx
          .update(readings)
          .set({
            duration: sql`${readings.duration} + 1`,
            totalPrice: sql`${readings.totalPrice} + ${current.pricePerMinute}`
          })
          .where(eq(readings.id, id));
        return { ok: true as const, billedAmount: current.pricePerMinute };
      });
    },
    async creditBalance(id: number, amount: number, note?: string, type: Transaction['type'] = 'top_up') {
      return db.transaction(async (tx) => {
        const [before] = await tx.select().from(users).where(eq(users.id, id)).limit(1);
        if (!before) throw new Error('User not found');
        const [after] = await tx
          .update(users)
          .set({ accountBalance: sql`${users.accountBalance} + ${amount}` })
          .where(eq(users.id, id))
          .returning();
        await tx.insert(transactions).values({
          userId: id,
          type,
          amount,
          balanceBefore: before.accountBalance,
          balanceAfter: after.accountBalance,
          note
        });
        return user(after);
      });
    },
    async listTransactions(userFilter?: number) {
      const rows = userFilter
        ? await db.select().from(transactions).where(eq(transactions.userId, userFilter)).orderBy(desc(transactions.createdAt))
        : await db.select().from(transactions).orderBy(desc(transactions.createdAt));
      return rows.map(transaction);
    },
    async createPost(input: Omit<ForumPost, 'id' | 'flagCount' | 'createdAt'>) {
      const [row] = await db.insert(forumPosts).values(input).returning();
      return post(row);
    },
    async listPosts(page = 1) {
      return (await db.select().from(forumPosts).orderBy(desc(forumPosts.createdAt)).limit(10).offset((page - 1) * 10)).map(post);
    },
    async getPost(id: number) {
      const [row] = await db.select().from(forumPosts).where(eq(forumPosts.id, id)).limit(1);
      if (!row) return null;
      const comments = (await db.select().from(forumComments).where(eq(forumComments.postId, id)).orderBy(desc(forumComments.createdAt))).map(comment);
      return { ...post(row), comments };
    },
    async createComment(input: Omit<ForumComment, 'id' | 'flagCount' | 'createdAt'>) {
      const [row] = await db.insert(forumComments).values(input).returning();
      return comment(row);
    },
    async flagContent(input: { postId?: number; commentId?: number; reporterId: number; reason: string }) {
      return db.transaction(async (tx) => {
        const [row] = await tx.insert(forumFlags).values(input).returning();
        if (input.postId) await tx.update(forumPosts).set({ flagCount: sql`${forumPosts.flagCount} + 1` }).where(eq(forumPosts.id, input.postId));
        if (input.commentId) await tx.update(forumComments).set({ flagCount: sql`${forumComments.flagCount} + 1` }).where(eq(forumComments.id, input.commentId));
        return flag(row);
      });
    },
    async deletePost(id: number) {
      await db.delete(forumPosts).where(eq(forumPosts.id, id));
      return true;
    },
    async deleteComment(id: number) {
      await db.delete(forumComments).where(eq(forumComments.id, id));
      return true;
    },
    async listFlags() {
      return (await db.select().from(forumFlags).where(sql`${forumFlags.reviewedAt} is null`).orderBy(desc(forumFlags.createdAt))).map(flag);
    },
    async createPremiumMessage(input: PremiumMessageCreateInput) {
      const [row] = await db.insert(premiumMessages).values(input).returning();
      return premium(row);
    },
    async getPremiumMessage(id: number) {
      const [row] = await db.select().from(premiumMessages).where(eq(premiumMessages.id, id)).limit(1);
      return row ? premium(row) : null;
    },
    async listPremiumMessagesForUser(currentUserId: number) {
      return (
        await db
          .select()
          .from(premiumMessages)
          .where(or(eq(premiumMessages.clientId, currentUserId), eq(premiumMessages.readerId, currentUserId)))
          .orderBy(desc(premiumMessages.createdAt))
      ).map(premium);
    },
    async respondToPremiumMessage(id: number, input: { responseContent: string; responsePrice: number }) {
      const [row] = await db
        .update(premiumMessages)
        .set({ ...input, unlockedAt: input.responsePrice === 0 ? new Date() : null })
        .where(eq(premiumMessages.id, id))
        .returning();
      return row ? premium(row) : null;
    },
    async unlockPremiumMessage(id: number) {
      return db.transaction(async (tx) => {
        const [message] = await tx.select().from(premiumMessages).where(eq(premiumMessages.id, id)).limit(1);
        if (!message) throw new Error('Message not found');
        if (message.unlockedAt) return premium(message);
        const [clientBefore] = await tx.select().from(users).where(eq(users.id, message.clientId)).limit(1);
        const [readerBefore] = await tx.select().from(users).where(eq(users.id, message.readerId)).limit(1);
        if (!clientBefore || !readerBefore) throw new Error('Participant not found');
        if (clientBefore.accountBalance < message.responsePrice) throw new Error('Insufficient funds');
        const split = calculateBillingSplit(message.responsePrice);
        const [clientAfter] = await tx
          .update(users)
          .set({ accountBalance: sql`${users.accountBalance} - ${message.responsePrice}` })
          .where(and(eq(users.id, message.clientId), sql`${users.accountBalance} >= ${message.responsePrice}`))
          .returning();
        if (!clientAfter) throw new Error('Insufficient funds');
        const [readerAfter] = await tx
          .update(users)
          .set({ accountBalance: sql`${users.accountBalance} + ${split.readerShare}` })
          .where(eq(users.id, message.readerId))
          .returning();
        await tx.insert(transactions).values([
          {
            userId: message.clientId,
            type: 'premium_message',
            amount: -message.responsePrice,
            balanceBefore: clientBefore.accountBalance,
            balanceAfter: clientAfter.accountBalance,
            note: 'Premium response unlocked'
          },
          {
            userId: message.readerId,
            type: 'reader_credit',
            amount: split.readerShare,
            balanceBefore: readerBefore.accountBalance,
            balanceAfter: readerAfter.accountBalance,
            note: 'Premium response reader share'
          }
        ]);
        const [unlocked] = await tx.update(premiumMessages).set({ unlockedAt: new Date() }).where(eq(premiumMessages.id, id)).returning();
        return premium(unlocked);
      });
    },
    async adminAdjustBalance(userToAdjust: number, amount: number, reason: string) {
      return this.creditBalance(userToAdjust, amount, reason, 'adjustment');
    },
    async payoutReader(readerIdToPay: number) {
      return db.transaction(async (tx) => {
        const [readerBefore] = await tx.select().from(users).where(and(eq(users.id, readerIdToPay), eq(users.role, 'reader'))).limit(1);
        if (!readerBefore) throw new Error('Reader not found');
        if (readerBefore.accountBalance < 1500) throw new Error('Reader balance is below payout threshold');
        const payoutAmount = readerBefore.accountBalance;
        const [readerAfter] = await tx.update(users).set({ accountBalance: 0 }).where(eq(users.id, readerIdToPay)).returning();
        await tx.insert(transactions).values({
          userId: readerIdToPay,
          type: 'payout',
          amount: -payoutAmount,
          balanceBefore: payoutAmount,
          balanceAfter: 0,
          note: 'Manual Stripe Connect payout'
        });
        return user(readerAfter);
      });
    }
  };
}
