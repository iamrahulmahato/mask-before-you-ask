import type { Detector } from './detectors/Detector';
import { pickLongest } from './overlaps';
import type { PlaceholderVault } from './PlaceholderVault';
import type { SettingsModel } from './SettingsModel';
import { ENTITY_INFO, ENTITY_TYPES, type EntityType, type MaskResult, type Match, type Segment } from './types';

/**
 * Prepended to the masked text when the setting is on. It names no concrete
 * placeholder, so an AI that repeats it cannot produce an "unknown placeholder".
 */
export const AI_INSTRUCTION =
  'Note: private details in this message were replaced with placeholders in square brackets. ' +
  'Keep every placeholder exactly as written (same brackets, capitals and number) so I can restore them later.';

export class MaskingEngine {
  /** Detector order matters: when two matches are the same length, the earlier detector wins. */
  constructor(
    private readonly detectors: readonly Detector[],
    private readonly vault: PlaceholderVault,
    private readonly settings: SettingsModel,
  ) {}

  mask(text: string): MaskResult {
    const found = this.detectors
      .filter((d) => this.settings.isEnabled(d.type))
      .flatMap((d) => d.detect(text));

    // Masked spans are chosen first, so a value the user kept visible can never
    // shield a different secret that overlaps it.
    const toMask = pickLongest(found.filter((m) => !this.settings.isKeptVisible(m.value)));
    const toKeep = pickLongest(found.filter((m) => this.settings.isKeptVisible(m.value)), toMask);

    const segments = this.buildSegments(text, toMask, toKeep);
    const body = segments.map((s) => (s.kind === 'masked' ? s.placeholder : s.text)).join('');
    const counts = countDistinct(segments);
    const instruction = this.settings.addInstruction && Object.keys(counts).length > 0 ? AI_INSTRUCTION : null;

    return {
      segments,
      maskedText: instruction ? `${instruction}\n\n${body}` : body,
      instruction,
      counts,
    };
  }

  private buildSegments(text: string, toMask: Match[], toKeep: Match[]): Segment[] {
    const masked = new Set(toMask);
    const spans = [...toMask, ...toKeep].sort((a, b) => a.start - b.start);
    const segments: Segment[] = [];
    let cursor = 0;
    for (const span of spans) {
      if (span.start > cursor) segments.push({ kind: 'text', text: text.slice(cursor, span.start) });
      segments.push(
        masked.has(span)
          ? { kind: 'masked', text: span.value, type: span.type, placeholder: this.vault.placeholderFor(span.type, span.value) }
          : { kind: 'kept', text: span.value, type: span.type },
      );
      cursor = span.end;
    }
    if (cursor < text.length) segments.push({ kind: 'text', text: text.slice(cursor) });
    return segments;
  }
}

function countDistinct(segments: Segment[]): Partial<Record<EntityType, number>> {
  const placeholders = new Map<EntityType, Set<string>>();
  for (const s of segments) {
    if (s.kind !== 'masked') continue;
    const set = placeholders.get(s.type) ?? new Set<string>();
    set.add(s.placeholder);
    placeholders.set(s.type, set);
  }
  return Object.fromEntries([...placeholders].map(([type, set]) => [type, set.size]));
}

const LIST_FORMAT = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

/** "Found 2 emails, 1 secret, and 1 name." */
export function summarize(counts: Partial<Record<EntityType, number>>): string {
  const parts = ENTITY_TYPES.flatMap((type) => {
    const n = counts[type] ?? 0;
    if (n === 0) return [];
    const { singular, plural } = ENTITY_INFO[type];
    return [`${String(n)} ${n === 1 ? singular : plural}`];
  });
  return parts.length === 0 ? 'No private data found.' : `Found ${LIST_FORMAT.format(parts)}.`;
}
