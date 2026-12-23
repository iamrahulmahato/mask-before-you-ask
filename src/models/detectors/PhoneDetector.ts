import { toMatch, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

// Digits glued to letters, "+", "#" or other number parts belong to something else
// (an ID, a version, an order number), so a phone may not start or end inside them.
const START = String.raw`(?<![\w+#@$€£/.-])`;
const END = String.raw`(?![\w@]|[.-]\d)`;

/**
 * Each entry is one well-known way of writing a phone number. A bare run of digits is
 * deliberately missing: on its own it is as likely to be an order or account number.
 */
const FORMATS: RegExp[] = [
  // International: +44 20 7946 0958, +1 (212) 555-0147, +4915112345678
  new RegExp(String.raw`${START}\+\d{1,3}(?:[ .-]?\(\d{1,4}\)|[ .-]?\d{1,5}){1,6}${END}`, 'g'),
  // North American: (212) 555-0147, 212-555-0147, 1-212-555-0147
  new RegExp(String.raw`${START}(?:1[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}${END}`, 'g'),
  // National numbers with a leading 0: 020 7946 0958, 07700 900123
  new RegExp(String.raw`${START}0\d{1,4}[ .-]\d{3,4}[ .-]?\d{3,4}${END}`, 'g'),
  // Numbers written in pairs: 06 12 34 56 78
  new RegExp(String.raw`${START}0\d(?:[ .-]\d{2}){4}${END}`, 'g'),
];

// Any reasonable number right after a word like "phone" or "call me at".
const AFTER_KEYWORD =
  /\b(?:phone|tel|telephone|mobile|mob|cell|call|whatsapp|fax|contact)(?:\s+(?:me|us|at|on|no\.?|number))*\s*[:#-]?\s*(\+?\d[\d ().-]{5,18}\d)(?![\w@]|[.-]\d)/gi;

// "Order #555-123-4567" or "invoice no. 0207946095" are references, not phones.
const REFERENCE_BEFORE =
  /\b(?:order|invoice|inv|ticket|case|ref|reference|tracking|account|acct|transaction|txn|id|po|sku|serial|confirmation|booking)\s*(?:no\.?|number|num|#|id)?\s*[:#-]?\s*$/i;

const DATE_LIKE = /^(?:\d{4}[ .-]\d{1,2}[ .-]\d{1,2}|\d{1,2}[ .-]\d{1,2}[ .-]\d{2,4})$/;

export class PhoneDetector implements Detector {
  readonly type = 'PHONE';

  detect(text: string): Match[] {
    const candidates: Match[] = [];
    for (const format of FORMATS) {
      for (const m of text.matchAll(format)) {
        candidates.push(toMatch(this.type, text, m.index, m.index + m[0].length));
      }
    }
    for (const m of text.matchAll(AFTER_KEYWORD)) {
      const number = m[1] ?? '';
      const end = m.index + m[0].length;
      candidates.push(toMatch(this.type, text, end - number.length, end));
    }
    return pickLongest(candidates.filter((c) => isPlausible(text, c)));
  }
}

function isPlausible(text: string, match: Match): boolean {
  const digits = match.value.replace(/\D/g, '').length;
  if (digits < 7 || digits > 15) return false; // E.164 caps numbers at 15 digits.
  if (DATE_LIKE.test(match.value)) return false;
  const before = text.slice(Math.max(0, match.start - 30), match.start);
  return !REFERENCE_BEFORE.test(before);
}
