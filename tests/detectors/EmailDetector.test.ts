import { describe, expect, it } from 'vitest';
import { EmailDetector } from '../../src/models/detectors/EmailDetector';
import { valuesFound } from '../helpers';

const detector = new EmailDetector();

describe('EmailDetector', () => {
  it.each([
    'priya.sharma@example.com',
    'first+tag@sub.example.co.uk',
    'o_brien-99@example.org',
    'UPPER.Case@Example.COM',
  ])('finds %s', (email) => {
    expect(valuesFound(detector, `Write to ${email} today.`)).toEqual([email]);
  });

  it('reports exact positions', () => {
    expect(detector.detect('Mail: a.b@example.com')).toEqual([
      { type: 'EMAIL', start: 6, end: 21, value: 'a.b@example.com' },
    ]);
  });

  it('leaves sentence punctuation and brackets outside the match', () => {
    expect(valuesFound(detector, '(see priya@example.com).')).toEqual(['priya@example.com']);
  });

  it('finds several addresses', () => {
    expect(valuesFound(detector, 'a@example.com, b@example.net; c@example.io')).toEqual([
      'a@example.com',
      'b@example.net',
      'c@example.io',
    ]);
  });

  it.each([
    'Follow @priya on social media',
    'Send it to priya@ by Friday',
    'The address user@localhost has no domain',
    'Version 1.2@3.4 is odd but not an email',
    'Price: 5@10.00',
  ])('ignores "%s"', (text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });
});
