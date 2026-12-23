import { toMatch, type Detector } from './Detector';
import type { Match } from '../types';

// Practical rather than RFC-complete: the RFC allows forms nobody pastes into a chat,
// and a looser pattern starts swallowing surrounding punctuation.
const EMAIL = /(?<![\w.%+-])[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9_%+-])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}(?![\w-]|\.[A-Za-z0-9])/g;

export class EmailDetector implements Detector {
  readonly type = 'EMAIL';

  detect(text: string): Match[] {
    return [...text.matchAll(EMAIL)].map((m) => toMatch(this.type, text, m.index, m.index + m[0].length));
  }
}
