import { describe, expect, it } from 'vitest';
import { selectDefaultOffer } from './select-default-offer';

const o = (id: string, price: number, inStock: boolean) => ({ id, price, inStock });

describe('selectDefaultOffer', () => {
  it('picks the lowest-priced offer (AC3)', () => {
    expect(selectDefaultOffer([o('a', 500, true), o('b', 450, true), o('c', 520, true)])).toBe('b');
  });

  it('never picks an out-of-stock offer (AC11)', () => {
    expect(selectDefaultOffer([o('a', 500, true), o('b', 450, false), o('c', 520, true)])).toBe('a');
  });

  it('gives a tie to the offer listed first (AC12)', () => {
    expect(selectDefaultOffer([o('A', 450, true), o('B', 450, true), o('C', 520, true)])).toBe('A');
  });

  it('returns null when nothing is in stock or there are no offers', () => {
    expect(selectDefaultOffer([o('a', 500, false)])).toBeNull();
    expect(selectDefaultOffer([])).toBeNull();
  });
});
