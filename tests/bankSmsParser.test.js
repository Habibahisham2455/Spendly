import { describe, it, expect } from 'vitest';
import { parseBankSms, detectCategoryFromText } from '../src/utils/bankSmsParser.js';

describe('detectCategoryFromText', () => {
  it('detects coffee category', () => {
    expect(detectCategoryFromText('Starbucks Coffee')).toBe('Drinks');
  });

  it('detects transport category', () => {
    expect(detectCategoryFromText('Uber trip Cairo')).toBe('Transport');
  });

  it('detects food category', () => {
    expect(detectCategoryFromText('McDonalds delivery')).toBe('Food');
  });

  it('falls back to Other', () => {
    expect(detectCategoryFromText('Random Payment 123')).toBe('Other');
  });
});

describe('parseBankSms', () => {
  it('parses typical card debit notification', () => {
    const sms = 'Purchase of USD 24.50 with card ending 4321 at Starbucks on 2026-11-20. Avail Bal: $1,200.00';
    const result = parseBankSms(sms);

    expect(result.success).toBe(true);
    expect(result.transaction.amount).toBe(24.50);
    expect(result.transaction.type).toBe('expense');
    expect(result.transaction.category).toBe('Drinks');
    expect(result.transaction.accountEnding).toBe('4321');
    expect(result.transaction.note).toContain('Starbucks');
  });

  it('parses income credit notification', () => {
    const sms = 'Your account ending 9876 was credited by USD 3000.00 for Monthly Salary on Nov 01.';
    const result = parseBankSms(sms);

    expect(result.success).toBe(true);
    expect(result.transaction.amount).toBe(3000.00);
    expect(result.transaction.type).toBe('income');
    expect(result.transaction.accountEnding).toBe('9876');
  });

  it('returns failure on invalid or empty text', () => {
    expect(parseBankSms('').success).toBe(false);
    expect(parseBankSms('Your OTP is 123456').success).toBe(false);
  });
});
