import { describe, expect, it } from 'vitest';
import { CustomTermDetector } from '../../src/models/detectors/CustomTermDetector';
import { valuesFound } from '../helpers';

const detectorFor = (...terms: string[]) => new CustomTermDetector(() => terms);

describe('CustomTermDetector', () => {
  it('finds a term in any capitalisation', () => {
    expect(valuesFound(detectorFor('Northwind'), 'Northwind, NORTHWIND and northwind')).toEqual([
      'Northwind',
      'NORTHWIND',
      'northwind',
    ]);
  });

  it('matches whole words only', () => {
    expect(valuesFound(detectorFor('Ava'), 'Ava codes in Java.')).toEqual(['Ava']);
  });

  it('prefers the longer term when terms overlap', () => {
    expect(valuesFound(detectorFor('Northwind', 'Northwind Labs'), 'Northwind Labs ships')).toEqual(['Northwind Labs']);
  });

  it('treats regex characters as plain text', () => {
    expect(valuesFound(detectorFor('C++ (v2)'), 'We use C++ (v2) here')).toEqual(['C++ (v2)']);
    expect(valuesFound(detectorFor('a.b'), 'axb is not a.b')).toEqual(['a.b']);
  });

  it('always reads the current list of terms', () => {
    const terms: string[] = [];
    const detector = new CustomTermDetector(() => terms);
    expect(valuesFound(detector, 'Project Falcon')).toEqual([]);
    terms.push('Project Falcon');
    expect(valuesFound(detector, 'Project Falcon')).toEqual(['Project Falcon']);
  });

  it('finds nothing without terms', () => {
    expect(valuesFound(detectorFor(), 'Anything at all')).toEqual([]);
  });
});
