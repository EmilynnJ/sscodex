import type { ForumCategory, ReadingType, UserRole } from '@soulseer/shared';

export type AppUser = {
  id: number;
  auth0Id: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  bio?: string;
  specialties: string[];
  profileImage?: string;
  pricingChat: number;
  pricingVoice: number;
  pricingVideo: number;
  accountBalance: number;
  isOnline: boolean;
  stripeAccountId?: string;
  stripeCustomerId?: string;
  createdAt: string;
};

export type Reading = {
  id: number;
  readerId: number;
  clientId: number;
  type: ReadingType;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  pricePerMinute: number;
  startedAt: string | null;
  completedAt: string | null;
  duration: number;
  totalPrice: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  chatTranscript: Array<{ senderId: number; content: string; sentAt: string }>;
  rating: number | null;
  review: string | null;
  createdAt: string;
};

export type Transaction = {
  id: number;
  userId: number;
  type:
    | 'top_up'
    | 'reading_charge'
    | 'reader_credit'
    | 'platform_fee'
    | 'payout'
    | 'adjustment'
    | 'premium_message';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  readingId?: number;
  stripeId?: string;
  note?: string;
  createdAt: string;
};

export type ForumPost = {
  id: number;
  userId: number;
  title: string;
  content: string;
  category: ForumCategory;
  flagCount: number;
  createdAt: string;
};

export type ForumComment = {
  id: number;
  postId: number;
  userId: number;
  content: string;
  flagCount: number;
  createdAt: string;
};

export type ForumFlag = {
  id: number;
  postId?: number;
  commentId?: number;
  reporterId: number;
  reason: string;
  reviewedAt: string | null;
  createdAt: string;
};

export type PremiumMessage = {
  id: number;
  clientId: number;
  readerId: number;
  content: string;
  responseContent: string | null;
  responsePrice: number;
  unlockedAt: string | null;
  createdAt: string;
};

export type ReadingCreateInput = {
  clientId: number;
  readerId: number;
  type: ReadingType;
  pricePerMinute: number;
};

export type PremiumMessageCreateInput = {
  clientId: number;
  readerId: number;
  content: string;
};
