import { describe, expect, it } from 'vitest';
import { isViewable, retentionCutoff } from './retention';

describe('retention', () => {
  const stored = new Date('2016-02-10T00:00:00Z');

  it('cuts off 10 years, 10 months and 1 day after storage', () => {
    expect(retentionCutoff(stored).toISOString()).toBe('2026-12-11T00:00:00.000Z');
  });

  it('is viewable up to and including the cut-off (AC11)', () => {
    expect(isViewable(stored, new Date('2026-12-11T00:00:00Z'))).toBe(true);
  });

  it('is not viewable strictly after the cut-off (AC11)', () => {
    expect(isViewable(stored, new Date('2026-12-11T00:00:01Z'))).toBe(false);
  });

  it('clamps to the month end', () => {
    // 31 Mar + 10 months lands on 31 Jan, +1 day = 1 Feb.
    expect(retentionCutoff(new Date('2000-03-31T00:00:00Z')).toISOString()).toBe(
      '2011-02-01T00:00:00.000Z',
    );
    // 30 Apr + 10 months = 30 Feb -> clamped to 28 Feb, +1 day = 1 Mar.
    expect(retentionCutoff(new Date('2000-04-30T00:00:00Z')).toISOString()).toBe(
      '2011-03-01T00:00:00.000Z',
    );
  });
});
