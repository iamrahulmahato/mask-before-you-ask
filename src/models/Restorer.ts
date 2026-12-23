import type { PlaceholderVault } from './PlaceholderVault';
import { ENTITY_TYPES, type RestoreResult, type RestoredSegment } from './types';

// [EMAIL_1] plus the ways AIs tend to bend it: EMAIL_1, [email_1], (Email 1), <EMAIL-1>.
const PLACEHOLDER = new RegExp(
  String.raw`([\[({<]\s*)?\b(${ENTITY_TYPES.join('|')})([ _-]?)(\d+)\b(\s*[\])}>])?`,
  'gi',
);

// Anything still shaped like a placeholder, including types we never issue ([NAME_1]).
const PLACEHOLDER_SHAPE = /\[\s*[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_\d+\s*\]/g;

const CLOSING: Record<string, string> = { '[': ']', '(': ')', '{': '}', '<': '>' };

export class Restorer {
  constructor(private readonly vault: PlaceholderVault) {}

  restore(reply: string): RestoreResult {
    const segments: RestoredSegment[] = [];
    const unknown = new Set<string>();
    let restoredCount = 0;
    let cursor = 0;

    for (const m of reply.matchAll(PLACEHOLDER)) {
      const [token, open = '', type = '', separator = '', digits = '', close = ''] = m;
      if (!looksDeliberate(open, type, separator, close)) continue;

      const id = `${type.toUpperCase()}_${String(Number(digits))}`;
      const entry = this.vault.find(id);
      if (m.index > cursor) segments.push({ kind: 'text', text: reply.slice(cursor, m.index) });
      cursor = m.index + token.length;

      if (!entry) {
        unknown.add(`[${id}]`);
        segments.push({ kind: 'unknown', text: token });
        continue;
      }
      restoredCount++;
      // Brackets that pair up belong to the placeholder. A lone bracket belongs to the
      // surrounding text, e.g. the ")" in "(ask PERSON_1)".
      const paired = open !== '' && CLOSING[open.trim()] === close.trim();
      if (!paired && open) segments.push({ kind: 'text', text: open });
      segments.push({ kind: 'restored', text: entry.original, type: entry.type, placeholder: entry.placeholder });
      if (!paired && close) segments.push({ kind: 'text', text: close });
    }
    if (cursor < reply.length) segments.push({ kind: 'text', text: reply.slice(cursor) });

    for (const s of segments) {
      if (s.kind !== 'text') continue;
      for (const shape of s.text.matchAll(PLACEHOLDER_SHAPE)) unknown.add(shape[0].replace(/\s+/g, ''));
    }

    return {
      segments: mergeText(segments),
      text: segments.map((s) => s.text).join(''),
      restoredCount,
      unknownPlaceholders: [...unknown],
    };
  }
}

/**
 * Without brackets, "term 1" or "card 2" in normal prose would be replaced by mistake.
 * So a bare token must either be uppercase (PERSON 1) or use _ or - (person_1).
 */
function looksDeliberate(open: string, type: string, separator: string, close: string): boolean {
  if (open && close) return true;
  return type === type.toUpperCase() || separator === '_' || separator === '-';
}

function mergeText(segments: RestoredSegment[]): RestoredSegment[] {
  const merged: RestoredSegment[] = [];
  for (const s of segments) {
    const last = merged.at(-1);
    if (s.kind === 'text' && last?.kind === 'text') last.text += s.text;
    else merged.push({ ...s });
  }
  return merged;
}
