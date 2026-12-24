import { describe, expect, it } from 'vitest';
import { editDistance } from './edit-distance';

describe('editDistance', () => {
  it('is 0 for equal strings', () => {
    expect(editDistance('चाय', 'चाय')).toBe(0);
  });

  it('counts one substitution as 1', () => {
    expect(editDistance('चाय', 'चाए')).toBe(1);
  });

  it('counts one insertion or deletion as 1', () => {
    expect(editDistance('चाय', 'चा')).toBe(1);
    expect(editDistance('tea', 'team')).toBe(1);
  });

  it('counts two edits as 2', () => {
    expect(editDistance('चएए', 'चाय')).toBe(2);
  });

  it('counts code points, not UTF-16 units', () => {
    expect(editDistance('a😀b', 'a😁b')).toBe(1);
  });
});
