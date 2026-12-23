import { describe, expect, it } from 'vitest';
import { CreditCardDetector, passesLuhn } from '../../src/models/detectors/CreditCardDetector';
import { valuesFound } from '../helpers';

const detector = new CreditCardDetector();

// Public test numbers from the card networks' documentation.
describe('CreditCardDetector', () => {
  it.each([
    ['Visa with spaces', '4111 1111 1111 1111'],
    ['Visa without spaces', '4111111111111111'],
    ['Mastercard with dashes', '5555-5555-5555-4444'],
    ['Amex in 4-6-5 groups', '3782 822463 10005'],
    ['Discover', '6011111111111117'],
  ])('finds %s', (_label, card) => {
    expect(valuesFound(detector, `Card: ${card}.`)).toEqual([card]);
  });

  it.each([
    ['a number that fails Luhn', '4111 1111 1111 1112'],
    ['too short', '4111 1111 111'],
    ['all zeros (passes Luhn, no network)', '0000 0000 0000 0000'],
    ['an unknown network prefix', '9111 1111 1111 1111'],
    ['mixed separators', '4111 1111-1111 1111'],
    ['part of a longer number', '41111111111111112222'],
    ['an order number', 'Order 84720193'],
  ])('ignores %s', (_label, text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });

  it('implements the Luhn checksum', () => {
    expect(passesLuhn('79927398713')).toBe(true);
    expect(passesLuhn('79927398710')).toBe(false);
  });
});
