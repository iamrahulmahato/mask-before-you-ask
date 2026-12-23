import { Observable } from './Observable';
import { ENTITY_TYPES, type EntityType } from './types';

export type AddTermResult = { ok: true } | { ok: false; error: string };

const MAX_TERM_LENGTH = 100;

/**
 * What the user has chosen: which detectors run, extra terms to always mask, values to
 * leave visible (false positives), and whether to add the instruction line.
 * Kept in memory like the vault, because custom terms and kept values are private too.
 */
export class SettingsModel extends Observable {
  private readonly enabled = new Set<EntityType>(ENTITY_TYPES);
  private terms: string[] = [];
  // Keyed by lowercase value so "Priya" and "PRIYA" are kept visible together.
  private readonly kept = new Map<string, string>();
  private instruction = true;

  isEnabled(type: EntityType): boolean {
    return this.enabled.has(type);
  }

  setEnabled(type: EntityType, enabled: boolean): void {
    if (enabled) this.enabled.add(type);
    else this.enabled.delete(type);
    this.notify();
  }

  get customTerms(): readonly string[] {
    return this.terms;
  }

  addCustomTerm(raw: string): AddTermResult {
    const term = raw.trim().replace(/\s+/g, ' ');
    if (term.length < 2) return { ok: false, error: 'Enter at least 2 characters.' };
    if (term.length > MAX_TERM_LENGTH) return { ok: false, error: `Keep terms under ${String(MAX_TERM_LENGTH)} characters.` };
    if (this.terms.some((t) => t.toLowerCase() === term.toLowerCase())) {
      return { ok: false, error: `"${term}" is already in the list.` };
    }
    this.terms = [...this.terms, term];
    this.notify();
    return { ok: true };
  }

  removeCustomTerm(term: string): void {
    this.terms = this.terms.filter((t) => t !== term);
    this.notify();
  }

  /** The user says this value is not private (a false positive). */
  keepVisible(value: string): void {
    this.kept.set(keyOf(value), value);
    this.notify();
  }

  maskAgain(value: string): void {
    this.kept.delete(keyOf(value));
    this.notify();
  }

  isKeptVisible(value: string): boolean {
    return this.kept.has(keyOf(value));
  }

  get keptValues(): readonly string[] {
    return [...this.kept.values()];
  }

  get addInstruction(): boolean {
    return this.instruction;
  }

  setAddInstruction(on: boolean): void {
    this.instruction = on;
    this.notify();
  }

  /** Forgets everything the user typed. Detector toggles are preferences, so they stay. */
  clearUserData(): void {
    this.terms = [];
    this.kept.clear();
    this.notify();
  }
}

function keyOf(value: string): string {
  return value.trim().toLowerCase();
}
