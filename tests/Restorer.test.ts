import { beforeEach, describe, expect, it } from 'vitest';
import { PlaceholderVault } from '../src/models/PlaceholderVault';
import { Restorer } from '../src/models/Restorer';

let restorer: Restorer;

beforeEach(() => {
  const vault = new PlaceholderVault();
  vault.placeholderFor('PERSON', 'Priya Sharma');
  vault.placeholderFor('EMAIL', 'priya@example.com');
  vault.placeholderFor('TERM', 'Northwind');
  vault.placeholderFor('CARD', '4111 1111 1111 1111');
  restorer = new Restorer(vault);
});

const restored = (reply: string) => restorer.restore(reply).text;

describe('Restorer', () => {
  it('puts original values back', () => {
    expect(restored('Hi [PERSON_1], we wrote to [EMAIL_1].')).toBe('Hi Priya Sharma, we wrote to priya@example.com.');
  });

  it.each([
    ['missing brackets', 'Dear PERSON_1,'],
    ['lower case', 'Dear [person_1],'],
    ['mixed case', 'Dear [Person_1],'],
    ['space instead of underscore', 'Dear [PERSON 1],'],
    ['hyphen instead of underscore', 'Dear [PERSON-1],'],
    ['round brackets', 'Dear (PERSON_1),'],
    ['curly brackets', 'Dear {PERSON_1},'],
    ['angle brackets', 'Dear <PERSON_1>,'],
    ['spaces inside brackets', 'Dear [ PERSON_1 ],'],
    ['leading zero', 'Dear [PERSON_01],'],
  ])('still works with %s', (_label, reply) => {
    expect(restored(reply)).toBe('Dear Priya Sharma,');
  });

  it('keeps markdown formatting around a placeholder', () => {
    expect(restored('Dear **[PERSON_1]**,')).toBe('Dear **Priya Sharma**,');
  });

  it('keeps brackets that belong to the surrounding sentence', () => {
    expect(restored('(ask PERSON_1)')).toBe('(ask Priya Sharma)');
    expect(restored('[see EMAIL_1')).toBe('[see priya@example.com');
  });

  it('keeps punctuation and possessives next to a placeholder', () => {
    expect(restored("[PERSON_1]'s card ([CARD_1]) was refunded.")).toBe(
      "Priya Sharma's card (4111 1111 1111 1111) was refunded.",
    );
  });

  it('does not touch ordinary words that only resemble a placeholder', () => {
    const text = 'See term 1 of the contract, card 2 in the deck and person 1 on the list.';
    expect(restored(text)).toBe(text);
  });

  it('does not match inside longer identifiers', () => {
    expect(restored('MY_EMAIL_1_VAR and EMAIL_12')).toBe('MY_EMAIL_1_VAR and EMAIL_12');
  });

  it('warns about placeholders it does not know', () => {
    const result = restorer.restore('Thanks [PERSON_1] and [PERSON_7]. Also [NAME_1] and email_9.');
    expect(result.text).toBe('Thanks Priya Sharma and [PERSON_7]. Also [NAME_1] and email_9.');
    expect(result.unknownPlaceholders).toEqual(['[PERSON_7]', '[EMAIL_9]', '[NAME_1]']);
  });

  it('reports what it restored as segments', () => {
    const result = restorer.restore('Hi [PERSON_1] and [PERSON_7]!');
    expect(result.restoredCount).toBe(1);
    expect(result.segments).toEqual([
      { kind: 'text', text: 'Hi ' },
      { kind: 'restored', text: 'Priya Sharma', type: 'PERSON', placeholder: '[PERSON_1]' },
      { kind: 'text', text: ' and ' },
      { kind: 'unknown', text: '[PERSON_7]' },
      { kind: 'text', text: '!' },
    ]);
  });

  it('returns the reply unchanged when there is nothing to restore', () => {
    const result = restorer.restore('No placeholders here.');
    expect(result).toEqual({
      segments: [{ kind: 'text', text: 'No placeholders here.' }],
      text: 'No placeholders here.',
      restoredCount: 0,
      unknownPlaceholders: [],
    });
  });
});
