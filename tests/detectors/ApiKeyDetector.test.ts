import { describe, expect, it } from 'vitest';
import { ApiKeyDetector } from '../../src/models/detectors/ApiKeyDetector';
import { FAKE } from '../fixtures/fakeSecrets';
import { valuesFound } from '../helpers';

const detector = new ApiKeyDetector();

describe('ApiKeyDetector', () => {
  it.each([
    ['AWS access key ID', FAKE.awsKeyId],
    ['GitHub token', FAKE.github],
    ['GitHub fine-grained token', FAKE.githubFineGrained],
    ['OpenAI-style key', FAKE.openai],
    ['Stripe key', FAKE.stripe],
    ['JWT', FAKE.jwt],
  ])('finds a %s anywhere in text', (_label, secret) => {
    expect(valuesFound(detector, `I pasted ${secret} by mistake`)).toEqual([secret]);
  });

  it('finds a whole private key block', () => {
    expect(valuesFound(detector, `key:\n${FAKE.privateKey}\nend`)).toEqual([FAKE.privateKey]);
  });

  it.each([
    ['password=', 'password=hunter22', 'hunter22'],
    ['secret:', 'client_secret: "s3cr3t-value"', 's3cr3t-value'],
    ['token:', 'token: abc123def456', 'abc123def456'],
    ['api_key =', 'STRIPE_API_KEY = live_value_123', 'live_value_123'],
    ['JSON style', '"db_password": "Tr0ub4dor&3"', 'Tr0ub4dor&3'],
    ['Bearer header', 'Authorization: Bearer abcdefghijklmnop1234', 'abcdefghijklmnop1234'],
  ])('masks only the value after %s', (_label, text, value) => {
    expect(valuesFound(detector, text)).toEqual([value]);
  });

  it('reports a key once when a format and a keyword both match it', () => {
    expect(valuesFound(detector, `AWS_ACCESS_KEY_ID=${FAKE.awsKeyId}`)).toEqual([FAKE.awsKeyId]);
  });

  it.each([
    ['ordinary words', 'The secret to good soup is patience.'],
    ['a short value', 'secret: no'],
    ['a keyword with nothing after it', 'Reset your password today'],
    ['a lowercase lookalike of an AWS key', 'akiaiosfodnn7example'],
    ['a too-short GitHub-like prefix', 'ghp_short'],
    ['a word that starts with sk-', 'sk-ate park'],
  ])('ignores %s', (_label, text) => {
    expect(valuesFound(detector, text)).toEqual([]);
  });
});
