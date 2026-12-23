import nlp from 'compromise';
import { findAll, wholeWord, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

// Titles stay visible ("Dr. [PERSON_1]") because they help the AI and identify nobody.
const HONORIFIC = /^(?:mr|mrs|ms|miss|mx|dr|prof|sir|madam|dame|lord|lady)\.?\s+/i;

/**
 * Person names via compromise, a small rule-based NLP library that runs in the
 * browser. No model download and no server, which keeps the privacy promise.
 */
export class NameDetector implements Detector {
  readonly type = 'PERSON';

  detect(text: string): Match[] {
    const names = new Set<string>();
    for (const found of nlp(text).people().out('array')) {
      const name = cleanName(found);
      if (!/^\p{Lu}/u.test(name) || name.length < 2) continue;
      names.add(name);
      // compromise spots "Priya Sharma" but often misses a later "Priya" on its own,
      // so each part of a full name is searched for separately.
      for (const part of name.split(/\s+/)) {
        if (part.length >= 2) names.add(part);
      }
    }
    // Case-sensitive on purpose: "Mark" is a name, "mark" is usually a verb.
    const matches = [...names].flatMap((name) => findAll(this.type, text, wholeWord(name, '')));
    return pickLongest(matches);
  }
}

/** compromise keeps neighbouring punctuation ("Okafor,") and possessives ("John's"). */
function cleanName(raw: string): string {
  return raw
    .trim()
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    .replace(/['’]s$/u, '')
    .replace(HONORIFIC, '');
}
