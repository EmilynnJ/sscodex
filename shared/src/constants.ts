export const MINIMUM_READING_BALANCE_CENTS = 500;
export const MINIMUM_TOP_UP_CENTS = 500;
export const MAX_MONEY_CENTS = 10_000_000;
export const READER_SHARE_PERCENT = 0.7;

export const readingTypes = ['chat', 'voice', 'video'] as const;
export const userRoles = ['client', 'reader', 'admin'] as const;
export const readingStatuses = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'] as const;
export const paymentStatuses = ['pending', 'paid', 'refunded'] as const;
export const transactionTypes = [
  'top_up',
  'reading_charge',
  'reader_credit',
  'platform_fee',
  'payout',
  'adjustment',
  'premium_message'
] as const;
export const forumCategories = ['General', 'Readings', 'Spiritual Growth', 'Ask a Reader', 'Announcements'] as const;
