/**
 * Fake credentials for tests. Each one is glued together at runtime so the source never
 * contains a complete token, which keeps GitHub secret scanning and push protection
 * quiet. None of these has ever been a real key.
 */
const join = (...parts: string[]): string => parts.join('');

export const FAKE = {
  /** AWS's own documentation example, safe to commit as is. */
  awsKeyId: 'AKIAIOSFODNN7EXAMPLE',
  github: join('ghp', '_', 'FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE0000'),
  githubFineGrained: join('github', '_pat_', '11FAKEFAKE000000000000', '_', 'x'.repeat(59)),
  openai: join('sk', '-proj-', 'FAKEexampleKEY000000000000000000'),
  stripe: join('sk', '_test_', 'FAKE0000000000000000000000'),
  jwt: join(
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
    '.',
    'eyJzdWIiOiJGQUtFIiwibmFtZSI6IkZha2UgVXNlciJ9',
    '.',
    'ZmFrZS1zaWduYXR1cmUtZm9yLXRlc3Rz',
  ),
  privateKey: join('-----BEGIN ', 'PRIVATE KEY-----\n', 'MIIBfakefakefakefake\n', '-----END ', 'PRIVATE KEY-----'),
};
