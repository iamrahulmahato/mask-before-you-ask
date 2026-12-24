import type { Match } from './types';

/**
 * Longest wins, because the longer span is usually the fuller reading (an email over a
 * name inside it). Ties go to the earlier start, then the earlier item, so order sets priority.
 */
export function pickLongest(matches: readonly Match[], blocked: readonly Match[] = []): Match[] {
  const ranked = matches
    .map((match, order) => ({ match, order }))
    .sort(
      (a, b) =>
        length(b.match) - length(a.match) || a.match.start - b.match.start || a.order - b.order,
    );

  // One flag per character is simpler than interval maths and stays linear on long logs.
  const size = [...matches, ...blocked].reduce((max, m) => Math.max(max, m.end), 0);
  const taken = new Uint8Array(size);
  for (const span of blocked) taken.fill(1, span.start, span.end);

  const kept: Match[] = [];
  for (const { match } of ranked) {
    if (taken.subarray(match.start, match.end).includes(1)) continue;
    taken.fill(1, match.start, match.end);
    kept.push(match);
  }
  return kept.sort((a, b) => a.start - b.start);
}

function length(match: Match): number {
  return match.end - match.start;
}
