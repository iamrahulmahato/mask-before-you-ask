import { toMatch, type Detector } from './Detector';
import type { Match } from '../types';

// 13 to 19 digits, written solid or in groups separated by single spaces or dashes.
const CANDIDATE = /(?<![\d.-])\d(?:[ -]?\d){12,18}(?![\d]|[.-]\d)/g;

export class CreditCardDetector implements Detector {
  readonly type = 'CARD';

  detect(text: string): Match[] {
    return [...text.matchAll(CANDIDATE)]
      .filter((m) => isCardNumber(m[0]))
      .map((m) => toMatch(this.type, text, m.index, m.index + m[0].length));
  }
}

function isCardNumber(candidate: string): boolean {
  // Mixed separators ("4111 1111-1111 1111") usually mean several numbers run together.
  if (candidate.includes(' ') && candidate.includes('-')) return false;
  const digits = candidate.replace(/\D/g, '');
  // Card networks start with 2-6 (Mastercard, Amex, Visa, Discover...). This also
  // rejects runs of zeros, which pass the Luhn check.
  if (!/^[2-6]/.test(digits)) return false;
  return passesLuhn(digits);
}

/**
 * The Luhn checksum every card number carries. Random 16-digit numbers fail it 9 times
 * out of 10, which removes most order numbers and IDs.
 */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}
