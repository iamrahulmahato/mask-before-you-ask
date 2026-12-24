import { findAll, toMatch, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

/** Documented shapes that ordinary words never match, so they are safe to find anywhere. */
const KNOWN_FORMATS: RegExp[] = [
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, // AWS access key ID
  /\bgh[pousr]_[A-Za-z0-9]{36,255}\b/g, // GitHub classic tokens
  /\bgithub_pat_[A-Za-z0-9_]{22,255}\b/g, // GitHub fine-grained tokens
  /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/g, // OpenAI-style keys
  /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{10,99}\b/g, // Stripe keys
  /\bwhsec_[A-Za-z0-9+/=]{20,}/g, // Stripe webhook secrets
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, // JWT (header.payload.signature)
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, // PEM private keys
];

/**
 * Only the value is masked, so the AI still sees which setting it is. Values under 4
 * characters are skipped, because "secret: no" is far more often prose than a password.
 */
const AFTER_KEYWORD =
  /\b[\w.-]*(?:password|passwd|pwd|passphrase|secret|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|auth|credentials?)[\w.-]*["']?\s*[:=]\s*["']?(?:(?:Bearer|Basic|Token)\s+)?([^\s"',;]{4,})/gi;

// "Authorization: Bearer <token>" from pasted curl commands and logs.
const BEARER = /\bBearer\s+([A-Za-z0-9._~+/-]{16,}=*)/g;

export class ApiKeyDetector implements Detector {
  readonly type = 'SECRET';

  detect(text: string): Match[] {
    const matches = KNOWN_FORMATS.flatMap((format) => findAll(this.type, text, format));
    for (const pattern of [AFTER_KEYWORD, BEARER]) {
      for (const m of text.matchAll(pattern)) {
        // The value is the last thing the pattern consumes, so it ends where the match ends.
        const value = m[1] ?? '';
        const end = m.index + m[0].length;
        matches.push(toMatch(this.type, text, end - value.length, end));
      }
    }
    return pickLongest(matches);
  }
}
