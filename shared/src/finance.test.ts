import { describe, expect, it } from 'vitest';
import {
  assertTopUpAmount,
  calculateBillingSplit,
  canAffordMinimumReading,
  formatCents,
  normalizeCents
} from './finance';

describe('finance helpers', () => {
  it('stores and formats money as integer cents', () => {
    expect(normalizeCents('25.49')).toBe(2549);
    expect(normalizeCents(500)).toBe(500);
    expect(formatCents(2549)).toBe('$25.49');
  });

  it('rejects unsafe monetary amounts', () => {
    expect(() => normalizeCents('-1')).toThrow('Amount must be at least 1 cent');
    expect(() => normalizeCents('4.999')).toThrow('Use cents, not fractions of a cent');
    expect(() => normalizeCents(Number.NaN)).toThrow('Amount must be a finite number');
  });

  it('enforces the launch top-up minimum', () => {
    expect(assertTopUpAmount(499)).toEqual({ ok: false, message: 'Minimum top-up is $5.00' });
    expect(assertTopUpAmount(500)).toEqual({ ok: true });
  });

  it('calculates reader and platform split using integer math', () => {
    expect(calculateBillingSplit(999)).toEqual({
      readerShare: 699,
      platformShare: 300
    });
  });

  it('requires a five dollar balance before a reading can start', () => {
    expect(canAffordMinimumReading(499)).toBe(false);
    expect(canAffordMinimumReading(500)).toBe(true);
  });
});
