import { toMatch, type Detector } from './Detector';
import { pickLongest } from '../overlaps';
import type { Match } from '../types';

const OCTET = String.raw`(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)`;

// The lookarounds stop "1.2.3.4.5" (a version) from yielding an address, while still
// allowing a full stop at the end of a sentence.
const IPV4 = new RegExp(String.raw`(?<![\w.])${OCTET}(?:\.${OCTET}){3}(?!\.?\d|\w)`, 'g');

// A loose net for IPv6; isIpv6 then checks the structure properly.
const IPV6_CANDIDATE = /(?<![\w:])(?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{0,4}(?![\w:])/g;

export class IpAddressDetector implements Detector {
  readonly type = 'IP';

  detect(text: string): Match[] {
    const matches = [...text.matchAll(IPV4)].map((m) => toMatch(this.type, text, m.index, m.index + m[0].length));
    for (const m of text.matchAll(IPV6_CANDIDATE)) {
      if (isIpv6(m[0])) matches.push(toMatch(this.type, text, m.index, m.index + m[0].length));
    }
    return pickLongest(matches);
  }
}

/**
 * Eight groups, or fewer with exactly one "::". This rejects times (10:30:45) and MAC
 * addresses (00:1A:2B:3C:4D:5E), which have the right characters but the wrong shape.
 */
function isIpv6(candidate: string): boolean {
  const halves = candidate.split('::');
  if (halves.length > 2) return false;
  const groups = halves.flatMap((half) => (half === '' ? [] : half.split(':')));
  if (!groups.every((g) => /^[0-9A-Fa-f]{1,4}$/.test(g))) return false;
  return halves.length === 2 ? groups.length >= 1 && groups.length <= 7 : groups.length === 8;
}
