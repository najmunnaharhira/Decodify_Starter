import { describe, expect, it } from 'vitest';
import { isGuideReply } from '../../src/ai/guide';

describe('AI guide response guard', () => {
  it('accepts exactly three short lines', () => {
    expect(isGuideReply(['Keep going.', 'Collect signals.', 'Watch the sentinels.'])).toBe(true);
  });
  it('rejects malformed or oversized model output', () => {
    for (const value of [null, {}, ['only one'], ['a','b',42], ['a','b','x'.repeat(101)], ['a','b','\n']]) {
      expect(isGuideReply(value)).toBe(false);
    }
  });
});
