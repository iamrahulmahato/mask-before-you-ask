import { describe, expect, it } from 'vitest';
import { AI_INSTRUCTION } from '../src/models/MaskingEngine';
import { buildSampleReply, SAMPLE_PROMPT } from '../src/models/samples';
import { createModels } from './createApp';
import { FAKE } from './fixtures/fakeSecrets';

describe('mask, then restore', () => {
  it('gives back the original text exactly', () => {
    const { engine, restorer, settings } = createModels();
    settings.addCustomTerm('Northwind Labs');
    const masked = engine.mask(SAMPLE_PROMPT);
    const body = masked.maskedText.replace(`${AI_INSTRUCTION}\n\n`, '');
    expect(restorer.restore(body).text).toBe(SAMPLE_PROMPT);
  });

  it('round-trips every kind of secret', () => {
    const { engine, restorer, settings } = createModels();
    settings.setAddInstruction(false);
    const text = Object.values(FAKE).join('\n') + '\nphone +44 20 7946 0958, ip 2001:db8::1, card 5555-5555-5555-4444';
    const { maskedText } = engine.mask(text);
    for (const secret of Object.values(FAKE)) expect(maskedText).not.toContain(secret);
    expect(restorer.restore(maskedText).text).toBe(text);
  });

  it('masks everything private in the sample and leaves the date and order number', () => {
    const { engine, settings } = createModels();
    settings.setAddInstruction(false);
    const { maskedText, counts } = engine.mask(SAMPLE_PROMPT);
    for (const value of ['Priya', 'Sharma', 'priya.sharma@example.com', '555-0147', '4111', '203.0.113.42', 'AKIAIOSFODNN7EXAMPLE', 'Tr0ub4dor', 'Daniel Okafor']) {
      expect(maskedText).not.toContain(value);
    }
    expect(maskedText).toContain('#84720193');
    expect(maskedText).toContain('2024-03-15');
    expect(counts).toEqual({ EMAIL: 1, PHONE: 1, CARD: 1, SECRET: 2, IP: 1, PERSON: 3 });
  });

  it('restores the sample AI reply and flags the invented placeholder', () => {
    const { engine, restorer, vault } = createModels();
    engine.mask(SAMPLE_PROMPT);
    const reply = buildSampleReply(vault.entries());
    const result = restorer.restore(reply);
    expect(result.text).toContain('Hi Priya Sharma,');
    expect(result.text).toContain('priya.sharma@example.com');
    expect(result.text).toContain('+1 (212) 555-0147');
    expect(result.text).toContain('Daniel Okafor');
    expect(result.unknownPlaceholders).toEqual(['[PERSON_4]']);
  });
});
