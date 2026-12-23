import type { EntityType, VaultEntry } from './types';

/**
 * Demo text where every value is fake on purpose: example.com is reserved for docs,
 * 555-01xx numbers are reserved for fiction, 203.0.113.0/24 is a documentation
 * network, 4111 1111 1111 1111 is a public test card and AKIAIOSFODNN7EXAMPLE is
 * AWS's own documentation key. The order number and date show what is left alone.
 */
export const SAMPLE_PROMPT = `Hi! Can you help me write a short, friendly follow-up email?

Context: our customer Priya Sharma (priya.sharma@example.com, +1 (212) 555-0147) still hasn't received the refund for order #84720193, placed on 2024-03-15. Priya paid with card 4111 1111 1111 1111.

The payment worker on server 203.0.113.42 failed with these settings:
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
db_password=Tr0ub4dor&3

Please sign it from Daniel Okafor, Support Lead at Northwind Labs. Priya said she prefers email over phone.`;

/**
 * A pretend AI answer built from the placeholders that actually exist, so anyone can
 * try Restore without visiting a chatbot. It bends some placeholders the way real
 * models do (no brackets, lower case) and invents one, to show the warning.
 */
export function buildSampleReply(entries: readonly VaultEntry[]): string {
  const first = (type: EntityType) => entries.find((e) => e.type === type)?.placeholder;
  const bare = (placeholder: string) => placeholder.slice(1, -1);

  const person = first('PERSON');
  const lines: string[] = [person ? `Hi ${person},` : 'Hi there,', ''];

  lines.push("Thank you for your patience, and I'm sorry the refund is taking longer than it should.");
  const email = first('EMAIL');
  if (email) lines.push(`We'll send the confirmation to ${email.toLowerCase()} as soon as it is processed.`);
  const card = first('CARD');
  if (card) lines.push(`The money goes back to the card you used (${card}).`);
  const phone = first('PHONE');
  if (phone) lines.push(`If anything else comes up, we can also call you on ${bare(phone)}.`);

  const secret = first('SECRET');
  const ip = first('IP');
  if (secret || ip) {
    lines.push('', 'Internal note:');
    if (ip) lines.push(`- Restart the worker on ${ip}.`);
    if (secret) lines.push(`- Rotate ${secret} right away, because it was shared in plain text.`);
  }

  const people = entries.filter((e) => e.type === 'PERSON');
  const signer = people.at(-1)?.placeholder;
  lines.push('', 'Best regards,', signer && signer !== person ? signer : 'The support team');
  const term = first('TERM');
  if (term) lines.push(term);

  // A placeholder no one issued, so the "unknown placeholder" warning can be seen.
  lines.push('', `P.S. I have copied [PERSON_${String(people.length + 1)}] from billing.`);
  return lines.join('\n');
}
