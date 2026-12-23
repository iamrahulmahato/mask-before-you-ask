import { describe, expect, it } from 'vitest';
import type { Detector } from '../src/models/detectors/Detector';
import { AI_INSTRUCTION, MaskingEngine, summarize } from '../src/models/MaskingEngine';
import { PlaceholderVault } from '../src/models/PlaceholderVault';
import { SettingsModel } from '../src/models/SettingsModel';
import type { EntityType } from '../src/models/types';
import { createModels } from './createApp';

/** A detector that returns fixed spans, so overlap rules can be tested precisely. */
function fixed(type: EntityType, spans: [number, number][]): Detector {
  return {
    type,
    detect: (text) => spans.map(([start, end]) => ({ type, start, end, value: text.slice(start, end) })),
  };
}

function engineWith(...detectors: Detector[]) {
  const settings = new SettingsModel();
  settings.setAddInstruction(false);
  return new MaskingEngine(detectors, new PlaceholderVault(), settings);
}

describe('MaskingEngine', () => {
  it('gives the same value the same placeholder every time', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    const text = 'Priya Sharma called. Priya Sharma emailed. Then Priya Sharma left.';
    expect(engine.mask(text).maskedText).toBe('[PERSON_1] called. [PERSON_1] emailed. Then [PERSON_1] left.');
  });

  it('numbers different values of the same type in order', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    expect(engine.mask('a@example.com then b@example.com then a@example.com').maskedText).toBe(
      '[EMAIL_1] then [EMAIL_2] then [EMAIL_1]',
    );
  });

  it('treats different spellings of one value as the same value', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    const { maskedText } = engine.mask('4111 1111 1111 1111 or 4111-1111-1111-1111, Priya@Example.com or priya@example.com');
    expect(maskedText).toBe('[CARD_1] or [CARD_1], [EMAIL_1] or [EMAIL_1]');
  });

  it('keeps placeholders stable across separate messages in one session', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    engine.mask('First message from a@example.com');
    expect(engine.mask('Reply to b@example.com and a@example.com').maskedText).toBe(
      'Reply to [EMAIL_2] and [EMAIL_1]',
    );
  });

  describe('overlapping matches', () => {
    it('keeps the longest match', () => {
      const engine = engineWith(fixed('PERSON', [[0, 5]]), fixed('EMAIL', [[0, 17]]));
      expect(engine.mask('priya@example.com').maskedText).toBe('[EMAIL_1]');
    });

    it('keeps a long match that only partly overlaps a short one', () => {
      const engine = engineWith(fixed('PHONE', [[0, 6]]), fixed('CARD', [[3, 12]]));
      expect(engine.mask('abcdefghijkl').maskedText).toBe('abc[CARD_1]');
    });

    it('lets the earlier detector win when two matches are the same length', () => {
      const engine = engineWith(fixed('TERM', [[0, 5]]), fixed('PERSON', [[0, 5]]));
      expect(engine.mask('Priya').maskedText).toBe('[TERM_1]');
    });

    it('keeps separate matches that only touch', () => {
      const engine = engineWith(fixed('EMAIL', [[0, 3]]), fixed('PHONE', [[3, 6]]));
      expect(engine.mask('abcdef').maskedText).toBe('[EMAIL_1][PHONE_1]');
    });
  });

  it('skips detectors that are turned off', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    settings.setEnabled('EMAIL', false);
    expect(engine.mask('Mail a@example.com from 10.0.0.1').maskedText).toBe('Mail a@example.com from [IP_1]');
  });

  it('leaves values the user kept visible, and shows them as kept', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    settings.keepVisible('10.0.0.1');
    const result = engine.mask('Server 10.0.0.1 belongs to a@example.com');
    expect(result.maskedText).toBe('Server 10.0.0.1 belongs to [EMAIL_1]');
    expect(result.segments).toContainEqual({ kind: 'kept', text: '10.0.0.1', type: 'IP' });
  });

  it('does not let a kept value hide a different secret inside it', () => {
    const settings = new SettingsModel();
    settings.setAddInstruction(false);
    const engine = new MaskingEngine([fixed('PERSON', [[0, 15]]), fixed('TERM', [[6, 15]])], new PlaceholderVault(), settings);
    expect(engine.mask('Priya Northwind').maskedText).toBe('[PERSON_1]');
    settings.keepVisible('Priya Northwind');
    expect(engine.mask('Priya Northwind').maskedText).toBe('Priya [TERM_1]');
  });

  it('splits the input into segments that rebuild the original text', () => {
    const { engine } = createModels();
    const text = 'Hi Priya Sharma, your IP is 203.0.113.42.';
    const { segments } = engine.mask(text);
    expect(segments.map((s) => s.text).join('')).toBe(text);
    expect(segments.filter((s) => s.kind === 'masked').map((s) => s.placeholder)).toEqual(['[PERSON_1]', '[IP_1]']);
  });

  it('counts distinct values per type', () => {
    const { engine } = createModels();
    const { counts } = engine.mask('a@example.com, b@example.com, a@example.com, Priya Sharma');
    expect(counts).toEqual({ EMAIL: 2, PERSON: 1 });
  });

  describe('instruction line', () => {
    it('is added at the top when enabled and something was masked', () => {
      const { engine } = createModels();
      const result = engine.mask('Mail a@example.com');
      expect(result.instruction).toBe(AI_INSTRUCTION);
      expect(result.maskedText).toBe(`${AI_INSTRUCTION}\n\nMail [EMAIL_1]`);
    });

    it('is left out when nothing was masked', () => {
      const { engine } = createModels();
      expect(engine.mask('Nothing private here.').maskedText).toBe('Nothing private here.');
    });

    it('is left out when turned off', () => {
      const { engine, settings } = createModels();
      settings.setAddInstruction(false);
      expect(engine.mask('Mail a@example.com').instruction).toBeNull();
    });
  });
});

describe('summarize', () => {
  it('lists counts in a readable sentence', () => {
    expect(summarize({ EMAIL: 2, PERSON: 1, SECRET: 1 })).toBe('Found 2 emails, 1 secret, and 1 name.');
    expect(summarize({ IP: 1 })).toBe('Found 1 IP address.');
    expect(summarize({ PHONE: 3, CARD: 1 })).toBe('Found 3 phone numbers and 1 card number.');
  });

  it('says so when nothing was found', () => {
    expect(summarize({})).toBe('No private data found.');
  });
});
