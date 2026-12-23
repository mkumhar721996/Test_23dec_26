import { describe, expect, it } from 'vitest';
import { listRegions, taxRegistrationApplies } from './tax-regions';

describe('tax regions', () => {
  it('does not apply tax registration in Oregon, United States', () => {
    expect(taxRegistrationApplies('US-OR')).toBe(false);
  });

  it('applies tax registration in Ontario, Canada', () => {
    expect(taxRegistrationApplies('CA-ON')).toBe(true);
  });

  it('treats an unknown region as not applicable', () => {
    expect(taxRegistrationApplies('XX')).toBe(false);
  });

  it('lists regions with their tax flag', () => {
    const regions = listRegions();
    expect(regions.find((r) => r.code === 'CA-ON')?.taxRegistration).toBe(true);
    expect(regions.find((r) => r.code === 'US-OR')?.taxRegistration).toBe(false);
  });
});
