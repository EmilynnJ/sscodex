import { calculateBillingSplit } from '@soulseer/shared';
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

type DemoOptions = {
  clientBalance?: number;
};

const now = () => new Date().toISOString();

export type AppStore = ReturnType<typeof createDemoStore>;

export function createDemoStore(options: DemoOptions = {}) {
  let userId = 4;
  let readingId = 1;
  let transactionId = 1;
  let postId = 2;
  let commentId = 1;
  let flagId = 1;
  let premiumMessageId = 1;

  const users = new Map<number, AppUser>([
    [
      1,
      {
        id: 1,
        auth0Id: 'auth0|client-demo',
        email: 'client@soulseer.test',
        username: 'client_demo',
        fullName: 'Client Demo',
        role: 'client',
        specialties: [],
        pricingChat: 0,
        pricingVoice: 0,
        pricingVideo: 0,
        accountBalance: options.clientBalance ?? 5000,
        isOnline: false,
        createdAt: now()
      }
    ],
    [
      2,
      {
        id: 2,
        auth0Id: 'auth0|reader-emilynn',
        email: 'emilynn@soulseer.test',
        username: 'emilynn',
        fullName: 'Emilynn',
        role: 'reader',
        bio: 'Psychic medium and founder offering compassionate, judgment-free guidance.',
        specialties: ['Mediumship', 'Love', 'Life Path'],
        profileImage: 'https://i.postimg.cc/s2ds9RtC/FOUNDER.jpg',
        pricingChat: 299,
        pricingVoice: 499,
        pricingVideo: 699,
        accountBalance: 0,
        isOnline: true,
        stripeAccountId: 'acct_demo_reader',
        createdAt: now()
      }
    ],
    [
      3,
      {
        id: 3,
        auth0Id: 'auth0|admin-demo',
        email: 'admin@soulseer.test',
        username: 'admin',
        fullName: 'SoulSeer Admin',
        role: 'admin',
        specialties: [],
        pricingChat: 0,
        pricingVoice: 0,
        pricingVideo: 0,
        accountBalance: 0,
        isOnline: false,
        createdAt: now()
      }
    ]
  ]);

  const readings = new Map<number, Reading>();
  const transactions: Transaction[] = [];
  const forumPosts = new Map<number, ForumPost>([
    [
      1,
      {
        id: 1,
        userId: 3,
        title: 'Welcome to the SoulSeer community',
        content: 'Share spiritual questions, reading reflections, and community support here.',
        category: 'Announcements',
        flagCount: 0,
        createdAt: now()
      }
    ]
  ]);
  const forumComments = new Map<number, ForumComment>();
  const forumFlags = new Map<number, ForumFlag>();
  const premiumMessages = new Map<number, PremiumMessage>();

  const updateBalance = (targetUserId: number, amount: number, type: Transaction['type'], note?: string, readingForLog?: number) => {
    const user = users.get(targetUserId);
    if (!user) throw new Error('User not found');
    const before = user.accountBalance;
    user.accountBalance += amount;
    transactions.push({
      id: transactionId++,
      userId: targetUserId,
      type,
      amount,
      balanceBefore: before,
      balanceAfter: user.accountBalance,
      readingId: readingForLog,
      note,
      createdAt: now()
    });
    return user;
  };

  return {
    async listUsers() {
      return [...users.values()];
    },
    async listReaders() {
      return [...users.values()].filter((user) => user.role === 'reader');
    },
    async listOnlineReaders() {
      return [...users.values()].filter((user) => user.role === 'reader' && user.isOnline);
    },
    async getUser(id: number) {
      return users.get(id) ?? null;
    },
    async getUserByAuth0Id(auth0Id: string) {
      return [...users.values()].find((user) => user.auth0Id === auth0Id) ?? null;
    },
    async createOrSyncUser(input: { auth0Id: string; email: string; fullName: string; username?: string }) {
      const existing = [...users.values()].find((user) => user.auth0Id === input.auth0Id || user.email === input.email);
      if (existing) return existing;
      const user: AppUser = {
        id: userId++,
        auth0Id: input.auth0Id,
        email: input.email,
        username: input.username ?? input.email.split('@')[0],
        fullName: input.fullName,
        role: 'client',
        specialties: [],
        pricingChat: 0,
        pricingVoice: 0,
        pricingVideo: 0,
        accountBalance: 0,
        isOnline: false,
        createdAt: now()
      };
      users.set(user.id, user);
      return user;
    },
    async createReader(input: Partial<AppUser> & { email: string; fullName: string; username: string }) {
      const reader: AppUser = {
        id: userId++,
        auth0Id: input.auth0Id ?? `auth0|reader-${Date.now()}`,
        email: input.email,
        username: input.username,
        fullName: input.fullName,
        role: 'reader',
        bio: input.bio ?? '',
        specialties: input.specialties ?? [],
        profileImage: input.profileImage,
        pricingChat: input.pricingChat ?? 299,
        pricingVoice: input.pricingVoice ?? 499,
        pricingVideo: input.pricingVideo ?? 699,
        accountBalance: 0,
        isOnline: false,
        stripeAccountId: input.stripeAccountId,
        createdAt: now()
      };
      users.set(reader.id, reader);
      return reader;
    },
    async updateReader(id: number, input: Partial<AppUser>) {
      const reader = users.get(id);
      if (!reader || reader.role !== 'reader') return null;
      Object.assign(reader, input);
      return reader;
    },
    async setReaderOnline(id: number, isOnline: boolean) {
      const user = users.get(id);
      if (!user || user.role !== 'reader') return null;
      user.isOnline = isOnline;
      return user;
    },
    async createReading(input: ReadingCreateInput) {
      const reading: Reading = {
        id: readingId++,
        ...input,
        status: 'pending',
        startedAt: null,
        completedAt: null,
        duration: 0,
        totalPrice: 0,
        paymentStatus: 'pending',
        chatTranscript: [],
        rating: null,
        review: null,
        createdAt: now()
      };
      readings.set(reading.id, reading);
      return reading;
    },
    async getReading(id: number) {
      return readings.get(id) ?? null;
    },
    async listReadings() {
      return [...readings.values()];
    },
    async acceptReading(id: number) {
      const reading = readings.get(id);
      if (!reading) return null;
      reading.status = 'accepted';
      return reading;
    },
    async startReading(id: number) {
      const reading = readings.get(id);
      if (!reading) return null;
      reading.status = 'in_progress';
      reading.startedAt = reading.startedAt ?? now();
      return reading;
    },
    async completeReading(id: number) {
      const reading = readings.get(id);
      if (!reading) return null;
      reading.status = 'completed';
      reading.completedAt = now();
      reading.paymentStatus = 'paid';
      return reading;
    },
    async rateReading(id: number, rating: number, review?: string) {
      const reading = readings.get(id);
      if (!reading) return null;
      reading.rating = rating;
      reading.review = review ?? null;
      return reading;
    },
    async processReadingTick(id: number) {
      const reading = readings.get(id);
      if (!reading) throw new Error('Reading not found');
      const client = users.get(reading.clientId);
      const reader = users.get(reading.readerId);
      if (!client || !reader) throw new Error('Participant not found');
      if (client.accountBalance < reading.pricePerMinute) return { ok: false as const };
      const split = calculateBillingSplit(reading.pricePerMinute);
      updateBalance(client.id, -reading.pricePerMinute, 'reading_charge', 'Reading minute billed', reading.id);
      updateBalance(reader.id, split.readerShare, 'reader_credit', 'Reader share credited', reading.id);
      reading.duration += 1;
      reading.totalPrice += reading.pricePerMinute;
      return { ok: true as const, billedAmount: reading.pricePerMinute };
    },
    async creditBalance(id: number, amount: number, note?: string, type: Transaction['type'] = 'top_up') {
      return updateBalance(id, amount, type, note);
    },
    async listTransactions(userFilter?: number) {
      return userFilter ? transactions.filter((transaction) => transaction.userId === userFilter) : transactions;
    },
    async createPost(input: Omit<ForumPost, 'id' | 'flagCount' | 'createdAt'>) {
      const post: ForumPost = { id: postId++, flagCount: 0, createdAt: now(), ...input };
      forumPosts.set(post.id, post);
      return post;
    },
    async listPosts(page = 1) {
      const posts = [...forumPosts.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return posts.slice((page - 1) * 10, page * 10);
    },
    async getPost(id: number) {
      const post = forumPosts.get(id);
      if (!post) return null;
      return {
        ...post,
        comments: [...forumComments.values()].filter((comment) => comment.postId === id)
      };
    },
    async createComment(input: Omit<ForumComment, 'id' | 'flagCount' | 'createdAt'>) {
      const comment: ForumComment = { id: commentId++, flagCount: 0, createdAt: now(), ...input };
      forumComments.set(comment.id, comment);
      return comment;
    },
    async flagContent(input: { postId?: number; commentId?: number; reporterId: number; reason: string }) {
      const flag: ForumFlag = { id: flagId++, reviewedAt: null, createdAt: now(), ...input };
      forumFlags.set(flag.id, flag);
      if (input.postId) {
        const post = forumPosts.get(input.postId);
        if (post) post.flagCount += 1;
      }
      if (input.commentId) {
        const comment = forumComments.get(input.commentId);
        if (comment) comment.flagCount += 1;
      }
      return flag;
    },
    async deletePost(id: number) {
      return forumPosts.delete(id);
    },
    async deleteComment(id: number) {
      return forumComments.delete(id);
    },
    async listFlags() {
      return [...forumFlags.values()].filter((flag) => !flag.reviewedAt);
    },
    async createPremiumMessage(input: PremiumMessageCreateInput) {
      const message: PremiumMessage = {
        id: premiumMessageId++,
        ...input,
        responseContent: null,
        responsePrice: 0,
        unlockedAt: null,
        createdAt: now()
      };
      premiumMessages.set(message.id, message);
      return message;
    },
    async getPremiumMessage(id: number) {
      return premiumMessages.get(id) ?? null;
    },
    async listPremiumMessagesForUser(currentUserId: number) {
      return [...premiumMessages.values()].filter(
        (message) => message.clientId === currentUserId || message.readerId === currentUserId
      );
    },
    async respondToPremiumMessage(id: number, input: { responseContent: string; responsePrice: number }) {
      const message = premiumMessages.get(id);
      if (!message) return null;
      message.responseContent = input.responseContent;
      message.responsePrice = input.responsePrice;
      if (input.responsePrice === 0) message.unlockedAt = now();
      return message;
    },
    async unlockPremiumMessage(id: number) {
      const message = premiumMessages.get(id);
      if (!message) throw new Error('Message not found');
      const client = users.get(message.clientId);
      const reader = users.get(message.readerId);
      if (!client || !reader) throw new Error('Participant not found');
      if (message.unlockedAt) return message;
      if (client.accountBalance < message.responsePrice) throw new Error('Insufficient funds');
      const split = calculateBillingSplit(message.responsePrice);
      updateBalance(client.id, -message.responsePrice, 'premium_message', 'Premium response unlocked');
      updateBalance(reader.id, split.readerShare, 'reader_credit', 'Premium response reader share');
      message.unlockedAt = now();
      return message;
    },
    async adminAdjustBalance(userToAdjust: number, amount: number, reason: string) {
      return updateBalance(userToAdjust, amount, 'adjustment', reason);
    },
    async payoutReader(readerIdToPay: number) {
      const reader = users.get(readerIdToPay);
      if (!reader || reader.role !== 'reader') throw new Error('Reader not found');
      if (reader.accountBalance < 1500) throw new Error('Reader balance is below payout threshold');
      return updateBalance(reader.id, -reader.accountBalance, 'payout', 'Manual Stripe Connect payout');
    }
  };
}
