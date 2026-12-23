import { describe, expect, it } from 'vitest';
import { SAMPLE_PROMPT } from '../src/models/samples';
import { createModels } from './createApp';

describe('performance', () => {
  // A guard against regex blow-ups and quadratic overlap handling, not a benchmark,
  // so the limit is loose enough for slow CI machines.
  it('masks a 100 KB paste (a long log or document) in a few seconds at most', () => {
    const { engine } = createModels();
    const text = Array.from({ length: 200 }, (_, i) => `${SAMPLE_PROMPT}\nRequest ${String(i)} from 10.0.${String(i)}.7\n`).join('\n');
    expect(text.length).toBeGreaterThan(100_000);

    const started = performance.now();
    const { counts } = engine.mask(text);
    const elapsed = performance.now() - started;

    // 200 distinct request IPs plus the one in the sample text.
    expect(counts.IP).toBe(201);
    expect(elapsed).toBeLessThan(5000);
  });
});
