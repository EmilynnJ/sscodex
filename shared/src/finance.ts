import { MAX_MONEY_CENTS, MINIMUM_READING_BALANCE_CENTS, MINIMUM_TOP_UP_CENTS, READER_SHARE_PERCENT } from './constants';

export type ValidationResult = { ok: true } | { ok: false; message: string };

export function normalizeCents(value: number | string): number {
  const numeric = typeof value === 'string' ? Number(value) : value;

  if (!Number.isFinite(numeric)) {
    throw new Error('Amount must be a finite number');
  }

  const cents = typeof value === 'string' && value.includes('.') ? numeric * 100 : numeric;
  const hasFractionalCent = Math.abs(cents - Math.trunc(cents)) > Number.EPSILON;

  if (hasFractionalCent) {
    throw new Error('Use cents, not fractions of a cent');
  }

  if (cents < 1) {
    throw new Error('Amount must be at least 1 cent');
  }

  if (cents > MAX_MONEY_CENTS) {
    throw new Error('Amount exceeds allowed maximum');
  }

  return Math.trunc(cents);
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(cents / 100);
}

export function assertTopUpAmount(cents: number): ValidationResult {
  if (cents < MINIMUM_TOP_UP_CENTS) {
    return { ok: false, message: 'Minimum top-up is $5.00' };
  }

  if (cents > MAX_MONEY_CENTS) {
    return { ok: false, message: 'Amount exceeds allowed maximum' };
  }

  return { ok: true };
}

export function calculateBillingSplit(amountCents: number): { readerShare: number; platformShare: number } {
  const readerShare = Math.floor(amountCents * READER_SHARE_PERCENT);
  return {
    readerShare,
    platformShare: amountCents - readerShare
  };
}

export function canAffordMinimumReading(balanceCents: number): boolean {
  return balanceCents >= MINIMUM_READING_BALANCE_CENTS;
}
