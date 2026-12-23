import { Observable } from './Observable';
import type { EntityType, VaultEntry } from './types';

/**
 * Two-way map between placeholders and the values they hide.
 *
 * It lives only in memory, on purpose: localStorage would leave the user's private
 * values on disk long after the tab is closed. The cost is that a reload forgets the
 * mapping, which the UI warns about before the tab closes.
 */
export class PlaceholderVault extends Observable {
  private readonly byValue = new Map<string, VaultEntry>();
  private readonly byId = new Map<string, VaultEntry>();
  private readonly counters = new Map<EntityType, number>();

  /** Returns the existing placeholder for this value, or creates the next one. */
  placeholderFor(type: EntityType, value: string): string {
    const key = `${type}:${normalize(type, value)}`;
    const existing = this.byValue.get(key);
    if (existing) return existing.placeholder;

    const n = (this.counters.get(type) ?? 0) + 1;
    this.counters.set(type, n);
    const id = `${type}_${String(n)}`;
    const entry: VaultEntry = { placeholder: `[${id}]`, type, original: value };
    this.byValue.set(key, entry);
    this.byId.set(id, entry);
    this.notify();
    return entry.placeholder;
  }

  /** Looks up an id such as "EMAIL_1" (no brackets). */
  find(id: string): VaultEntry | undefined {
    return this.byId.get(id);
  }

  entries(): VaultEntry[] {
    return [...this.byId.values()];
  }

  get size(): number {
    return this.byId.size;
  }

  clear(): void {
    this.byValue.clear();
    this.byId.clear();
    this.counters.clear();
    this.notify();
  }
}

/**
 * Different spellings of the same value should share a placeholder, otherwise
 * "4111 1111 1111 1111" and "4111111111111111" would look like two cards to the AI.
 */
function normalize(type: EntityType, value: string): string {
  switch (type) {
    case 'PHONE':
    case 'CARD':
      return value.replace(/\D/g, '');
    case 'EMAIL':
    case 'PERSON':
    case 'TERM':
    case 'IP':
      return value.trim().toLowerCase();
    case 'SECRET':
      return value; // Secrets are case-sensitive.
  }
}
