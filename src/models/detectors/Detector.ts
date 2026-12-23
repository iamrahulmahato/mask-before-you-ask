import type { EntityType, Match } from '../types';

/**
 * One detector per kind of data. The engine only knows this interface, so supporting
 * a new kind means writing one class and adding it to the list in main.ts.
 */
export interface Detector {
  readonly type: EntityType;
  /** Returns every sensitive span found in `text`. Overlaps are the engine's job. */
  detect(text: string): Match[];
}

/** Shared helper so every detector builds matches the same way. */
export function toMatch(type: EntityType, text: string, start: number, end: number): Match {
  return { type, start, end, value: text.slice(start, end) };
}

/** Every match of `pattern` (which must use the g flag) as a Match of `type`. */
export function findAll(type: EntityType, text: string, pattern: RegExp): Match[] {
  return [...text.matchAll(pattern)].map((m) => toMatch(type, text, m.index, m.index + m[0].length));
}

/**
 * A pattern for `term` as a whole word, so "Ava" does not match inside "Java".
 * Unicode-aware, so it also works for names like "Zoë" or "Łukasz".
 */
export function wholeWord(term: string, flags: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(String.raw`(?<![\p{L}\p{N}_])${escaped}(?![\p{L}\p{N}_])`, `g${flags}u`);
}
