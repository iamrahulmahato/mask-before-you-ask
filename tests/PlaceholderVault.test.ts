import { describe, expect, it, vi } from 'vitest';
import { PlaceholderVault } from '../src/models/PlaceholderVault';

describe('PlaceholderVault', () => {
  it('creates numbered placeholders per type', () => {
    const vault = new PlaceholderVault();
    expect(vault.placeholderFor('EMAIL', 'a@example.com')).toBe('[EMAIL_1]');
    expect(vault.placeholderFor('EMAIL', 'b@example.com')).toBe('[EMAIL_2]');
    expect(vault.placeholderFor('PERSON', 'Priya')).toBe('[PERSON_1]');
  });

  it('returns the existing placeholder for a value it has seen', () => {
    const vault = new PlaceholderVault();
    vault.placeholderFor('PERSON', 'Priya');
    expect(vault.placeholderFor('PERSON', 'Priya')).toBe('[PERSON_1]');
    expect(vault.placeholderFor('PERSON', 'PRIYA')).toBe('[PERSON_1]');
    expect(vault.size).toBe(1);
  });

  it('keeps the first spelling as the original', () => {
    const vault = new PlaceholderVault();
    vault.placeholderFor('PHONE', '+1 (212) 555-0147');
    vault.placeholderFor('PHONE', '+1 212 555 0147');
    expect(vault.find('PHONE_1')?.original).toBe('+1 (212) 555-0147');
  });

  it('treats secrets as case-sensitive', () => {
    const vault = new PlaceholderVault();
    vault.placeholderFor('SECRET', 'AbC123xyz');
    expect(vault.placeholderFor('SECRET', 'abc123xyz')).toBe('[SECRET_2]');
  });

  it('finds entries by id and lists them in creation order', () => {
    const vault = new PlaceholderVault();
    vault.placeholderFor('IP', '10.0.0.1');
    vault.placeholderFor('EMAIL', 'a@example.com');
    expect(vault.find('IP_1')).toEqual({ placeholder: '[IP_1]', type: 'IP', original: '10.0.0.1' });
    expect(vault.find('IP_2')).toBeUndefined();
    expect(vault.entries().map((e) => e.placeholder)).toEqual(['[IP_1]', '[EMAIL_1]']);
  });

  it('forgets everything on clear and starts numbering again', () => {
    const vault = new PlaceholderVault();
    vault.placeholderFor('EMAIL', 'a@example.com');
    vault.clear();
    expect(vault.size).toBe(0);
    expect(vault.find('EMAIL_1')).toBeUndefined();
    expect(vault.placeholderFor('EMAIL', 'b@example.com')).toBe('[EMAIL_1]');
  });

  it('notifies listeners only when the mapping changes', () => {
    const vault = new PlaceholderVault();
    const listener = vi.fn();
    vault.subscribe(listener);
    vault.placeholderFor('EMAIL', 'a@example.com');
    vault.placeholderFor('EMAIL', 'a@example.com');
    vault.clear();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
