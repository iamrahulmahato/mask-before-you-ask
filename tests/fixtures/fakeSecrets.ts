/**
 * Each fake is joined from parts at runtime, so the source never holds a complete token
 * and GitHub secret scanning stays quiet. None of these has ever been a real key.
 */
export const FAKE = {
  /** AWS's own documentation example, safe to commit as is. */
  awsKeyId: 'AKIAIOSFODNN7EXAMPLE',
  github: ['ghp', '_', 'FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE0000'].join(''),
  githubFineGrained: ['github', '_pat_', '11FAKEFAKE000000000000', '_', 'x'.repeat(59)].join(''),
  openai: ['sk', '-proj-', 'FAKEexampleKEY000000000000000000'].join(''),
  stripe: ['sk', '_test_', 'FAKE0000000000000000000000'].join(''),
  jwt: [
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
    'eyJzdWIiOiJGQUtFIiwibmFtZSI6IkZha2UgVXNlciJ9',
    'ZmFrZS1zaWduYXR1cmUtZm9yLXRlc3Rz',
  ].join('.'),
  privateKey: ['-----BEGIN ', 'PRIVATE KEY-----\n', 'MIIBfakefakefakefake\n', '-----END ', 'PRIVATE KEY-----'].join(''),
};
