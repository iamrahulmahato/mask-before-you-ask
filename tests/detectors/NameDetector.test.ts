import { describe, expect, it } from 'vitest';
import { NameDetector } from '../../src/models/detectors/NameDetector';
import { valuesFound } from '../helpers';

const detector = new NameDetector();

describe('NameDetector', () => {
  it('finds full names', () => {
    expect(valuesFound(detector, 'Please sign it from Daniel Okafor, Support Lead.')).toEqual(['Daniel Okafor']);
  });

  it('finds later mentions of part of a full name', () => {
    const text = 'Priya Sharma emailed us. Priya paid by card. We told Sharma.';
    expect(valuesFound(detector, text)).toEqual(['Priya Sharma', 'Priya', 'Sharma']);
  });

  it('leaves titles and possessives outside the name', () => {
    expect(valuesFound(detector, 'Dr. Aisha Khan replied.')).toEqual(['Aisha Khan']);
    expect(valuesFound(detector, "John Smith's laptop broke.")).toEqual(['John Smith']);
  });

  it('handles names with accents', () => {
    expect(valuesFound(detector, 'Jürgen Müller joined the call.')).toEqual(['Jürgen Müller']);
  });

  it('does not match part of a longer word', () => {
    expect(valuesFound(detector, 'Maria Lopez wrote. Mariachi music played.')).toEqual(['Maria Lopez']);
  });

  it.each([
    ['places and companies', 'We flew to Paris and met the Apple team.'],
    ['ordinary words', 'Hope you will mark the date in May.'],
    ['an empty string', ''],
  ])('ignores %s', (_label, text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });
});
