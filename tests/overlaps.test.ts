import { describe, expect, it } from 'vitest';
import { pickLongest } from '../src/models/overlaps';
import type { Match } from '../src/models/types';

const span = (start: number, end: number): Match => ({ type: 'TERM', start, end, value: '' });

describe('pickLongest', () => {
  it('keeps the longest of overlapping spans and returns them in text order', () => {
    expect(pickLongest([span(10, 12), span(0, 3), span(1, 8)])).toEqual([span(1, 8), span(10, 12)]);
  });

  it('prefers the earlier span when lengths are equal', () => {
    expect(pickLongest([span(2, 5), span(0, 3)])).toEqual([span(0, 3)]);
  });

  it('never picks a span that overlaps a blocked one', () => {
    expect(pickLongest([span(0, 10), span(11, 13)], [span(5, 6)])).toEqual([span(11, 13)]);
  });

  it('handles an empty list', () => {
    expect(pickLongest([])).toEqual([]);
  });
});
