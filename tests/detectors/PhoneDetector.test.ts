import { describe, expect, it } from 'vitest';
import { PhoneDetector } from '../../src/models/detectors/PhoneDetector';
import { valuesFound } from '../helpers';

const detector = new PhoneDetector();

describe('PhoneDetector', () => {
  it.each([
    ['international with area code', '+1 (212) 555-0147'],
    ['UK international', '+44 20 7946 0958'],
    ['India international', '+91 98765 43210'],
    ['France international', '+33 1 23 45 67 89'],
    ['international without spaces', '+4915112345678'],
    ['North American with dashes', '212-555-0147'],
    ['North American with brackets', '(212) 555-0147'],
    ['North American with dots', '212.555.0147'],
    ['North American with country code', '1-800-555-0199'],
    ['UK national', '020 7946 0958'],
    ['UK mobile', '07700 900123'],
    ['French pairs', '06 12 34 56 78'],
  ])('finds %s: %s', (_label, phone) => {
    expect(valuesFound(detector, `You can reach me on ${phone} after 5pm.`)).toEqual([phone]);
  });

  it('finds a plain run of digits after a word like "phone"', () => {
    expect(valuesFound(detector, 'Phone: 2125550147')).toEqual(['2125550147']);
    expect(valuesFound(detector, 'call me at 9876543210 tomorrow')).toEqual(['9876543210']);
  });

  it('keeps the full international number when a shorter format also matches', () => {
    expect(valuesFound(detector, 'Call +1 212-555-0147 now')).toEqual(['+1 212-555-0147']);
  });

  it.each([
    ['ISO date', 'Placed on 2024-03-15.'],
    ['European date', 'Due 15/03/2024 or 15.03.2024'],
    ['US date', 'Due 03-15-2024'],
    ['date after a phone keyword', 'Call on 2024-03-15'],
    ['order number', 'Order #84720193 is late'],
    ['order number with dashes', 'order number 212-555-0147 is late'],
    ['invoice reference', 'Invoice no. 020 7946 0958'],
    ['account number', 'Account: 07700 900123'],
    ['plain run of digits', 'Tracking 2125550147 shipped'],
    ['bare digits without context', 'The total was 2125550147 points'],
    ['IP address', 'Server 192.168.100.200'],
    ['version number', 'Upgrade to 10.4.12.3'],
    ['decimal number', 'Pi is 3.14159265'],
    ['time', 'Meet at 10:30:45'],
    ['money', 'It cost $1,234,567.89'],
    ['ID glued to letters', 'Ticket ABC212-555-0147'],
    ['card number', '4111 1111 1111 1111'],
  ])('ignores %s', (_label, text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });
});
