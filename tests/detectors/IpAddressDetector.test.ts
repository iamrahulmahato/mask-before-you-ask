import { describe, expect, it } from 'vitest';
import { IpAddressDetector } from '../../src/models/detectors/IpAddressDetector';
import { valuesFound } from '../helpers';

const detector = new IpAddressDetector();

describe('IpAddressDetector', () => {
  it.each([
    ['IPv4', '203.0.113.42'],
    ['IPv4 edge values', '255.255.255.0'],
    ['private IPv4', '10.0.0.1'],
    ['full IPv6', '2001:0db8:85a3:0000:0000:8a2e:0370:7334'],
    ['compressed IPv6', '2001:db8::1'],
    ['IPv6 loopback', '::1'],
  ])('finds %s', (_label, ip) => {
    expect(valuesFound(detector, `Server ${ip} is down`)).toEqual([ip]);
  });

  it('allows a full stop at the end of a sentence', () => {
    expect(valuesFound(detector, 'It runs on 10.0.0.1.')).toEqual(['10.0.0.1']);
  });

  it.each([
    ['an octet over 255', '256.1.1.1'],
    ['too few parts', '10.0.1'],
    ['a version string', 'v1.2.3.4'],
    ['a longer dotted number', '1.2.3.4.5'],
    ['a time', '10:30:45'],
    ['a MAC address', '00:1A:2B:3C:4D:5E'],
    ['C++ scope syntax', 'std::vector'],
    ['two IPv6 gaps', '2001::db8::1'],
  ])('ignores %s', (_label, text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });
});
