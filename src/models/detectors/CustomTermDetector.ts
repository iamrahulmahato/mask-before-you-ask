import { findAll, wholeWord, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

/** Terms come from a function, not a copy, so the detector always sees the current settings. */
export class CustomTermDetector implements Detector {
  readonly type = 'TERM';

  constructor(private readonly getTerms: () => readonly string[]) {}

  detect(text: string): Match[] {
    // Case-insensitive: "ACME" and "Acme" are the same secret.
    const matches = this.getTerms().flatMap((term) => findAll(this.type, text, wholeWord(term, 'i')));
    return pickLongest(matches);
  }
}
