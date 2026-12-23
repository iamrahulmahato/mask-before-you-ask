import { findAll, wholeWord, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

/**
 * Masks the words the user always wants hidden, like a company or project name.
 * Terms come from a function rather than a copy so the detector always sees the
 * current settings without anyone having to keep two lists in sync.
 */
export class CustomTermDetector implements Detector {
  readonly type = 'TERM';

  constructor(private readonly getTerms: () => readonly string[]) {}

  detect(text: string): Match[] {
    // Case-insensitive: "ACME" and "Acme" are the same secret.
    const matches = this.getTerms().flatMap((term) => findAll(this.type, text, wholeWord(term, 'i')));
    return pickLongest(matches);
  }
}
