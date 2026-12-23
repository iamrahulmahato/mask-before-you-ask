/**
 * Every kind of private data the app knows about. The key doubles as the placeholder
 * prefix ([EMAIL_1]), so adding a type here is all the masking side needs.
 */
export const ENTITY_INFO = {
  EMAIL: { label: 'Email addresses', singular: 'email', plural: 'emails' },
  PHONE: { label: 'Phone numbers', singular: 'phone number', plural: 'phone numbers' },
  CARD: { label: 'Credit card numbers', singular: 'card number', plural: 'card numbers' },
  SECRET: { label: 'API keys & secrets', singular: 'secret', plural: 'secrets' },
  IP: { label: 'IP addresses', singular: 'IP address', plural: 'IP addresses' },
  PERSON: { label: 'Person names', singular: 'name', plural: 'names' },
  TERM: { label: 'Custom terms', singular: 'custom term', plural: 'custom terms' },
} as const;

export type EntityType = keyof typeof ENTITY_INFO;

/** Display order for settings and summaries. */
export const ENTITY_TYPES = Object.keys(ENTITY_INFO) as EntityType[];

/** A span of the input that one detector believes is sensitive. `end` is exclusive. */
export interface Match {
  type: EntityType;
  start: number;
  end: number;
  value: string;
}

/**
 * The input split into pieces. One list drives both panes: the original view shows
 * `text`, the masked view shows `placeholder` for masked pieces.
 */
export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'masked'; text: string; type: EntityType; placeholder: string }
  | { kind: 'kept'; text: string; type: EntityType };

export interface MaskResult {
  segments: Segment[];
  /** Exactly what the user should paste into the AI, instruction line included. */
  maskedText: string;
  instruction: string | null;
  /** Number of distinct values masked per type. */
  counts: Partial<Record<EntityType, number>>;
}

export type RestoredSegment =
  | { kind: 'text'; text: string }
  | { kind: 'restored'; text: string; type: EntityType; placeholder: string }
  | { kind: 'unknown'; text: string };

export interface RestoreResult {
  segments: RestoredSegment[];
  text: string;
  restoredCount: number;
  /** Placeholder-looking tokens that are not in the vault, e.g. one the AI invented. */
  unknownPlaceholders: string[];
}

export interface VaultEntry {
  placeholder: string;
  type: EntityType;
  original: string;
}
