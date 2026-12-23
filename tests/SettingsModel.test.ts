import { describe, expect, it, vi } from 'vitest';
import { SettingsModel } from '../src/models/SettingsModel';
import { ENTITY_TYPES } from '../src/models/types';

describe('SettingsModel', () => {
  it('enables every detector and the instruction line by default', () => {
    const settings = new SettingsModel();
    expect(ENTITY_TYPES.every((type) => settings.isEnabled(type))).toBe(true);
    expect(settings.addInstruction).toBe(true);
  });

  it('turns detectors on and off', () => {
    const settings = new SettingsModel();
    settings.setEnabled('PHONE', false);
    expect(settings.isEnabled('PHONE')).toBe(false);
    settings.setEnabled('PHONE', true);
    expect(settings.isEnabled('PHONE')).toBe(true);
  });

  describe('custom terms', () => {
    it('adds trimmed terms and removes them', () => {
      const settings = new SettingsModel();
      expect(settings.addCustomTerm('  Northwind   Labs ')).toEqual({ ok: true });
      expect(settings.customTerms).toEqual(['Northwind Labs']);
      settings.removeCustomTerm('Northwind Labs');
      expect(settings.customTerms).toEqual([]);
    });

    it('rejects empty, too short, too long and duplicate terms', () => {
      const settings = new SettingsModel();
      settings.addCustomTerm('Falcon');
      expect(settings.addCustomTerm('   ').ok).toBe(false);
      expect(settings.addCustomTerm('a').ok).toBe(false);
      expect(settings.addCustomTerm('x'.repeat(101)).ok).toBe(false);
      expect(settings.addCustomTerm('FALCON')).toEqual({ ok: false, error: '"FALCON" is already in the list.' });
      expect(settings.customTerms).toEqual(['Falcon']);
    });
  });

  it('keeps values visible regardless of capitalisation, and can mask them again', () => {
    const settings = new SettingsModel();
    settings.keepVisible('Priya');
    expect(settings.isKeptVisible('PRIYA')).toBe(true);
    expect(settings.keptValues).toEqual(['Priya']);
    settings.maskAgain('priya');
    expect(settings.isKeptVisible('Priya')).toBe(false);
  });

  it('clears user data but keeps preferences', () => {
    const settings = new SettingsModel();
    settings.setEnabled('IP', false);
    settings.addCustomTerm('Falcon');
    settings.keepVisible('Priya');
    settings.clearUserData();
    expect(settings.customTerms).toEqual([]);
    expect(settings.keptValues).toEqual([]);
    expect(settings.isEnabled('IP')).toBe(false);
  });

  it('notifies listeners on every change', () => {
    const settings = new SettingsModel();
    const listener = vi.fn();
    const unsubscribe = settings.subscribe(listener);
    settings.setEnabled('EMAIL', false);
    settings.addCustomTerm('Falcon');
    settings.setAddInstruction(false);
    unsubscribe();
    settings.keepVisible('x1');
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
