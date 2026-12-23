import { describe, expect, it } from 'vitest';
import { validateBusinessDetails, type BusinessDetailsInput } from './business-details';

const complete: BusinessDetailsInput = {
  businessName: 'Harbor & Pine Outfitters',
  region: 'US-OR',
  contactName: 'Maria Okafor',
  contactEmail: 'maria@harborpine.example',
  contactPhone: '+1 206 555 0142',
  address: '418 Harbor Way, Astoria',
  governmentId: 'drivers-licence.pdf',
  bankAccount: '000123454821',
  bankStatement: 'statement.pdf',
};

describe('validateBusinessDetails', () => {
  it('accepts a region without tax registration and no tax ID (AC1)', () => {
    expect(validateBusinessDetails({ ...complete, region: 'US-OR', taxId: undefined })).toEqual({
      ok: true,
      errors: {},
    });
  });

  it('rejects a taxed region without a tax ID (AC8)', () => {
    const result = validateBusinessDetails({ ...complete, region: 'CA-ON', taxId: '' });
    expect(result.ok).toBe(false);
    expect(result.errors.taxId).toBe(
      'Enter your tax ID. It is required where tax registration applies.',
    );
  });

  it('accepts a taxed region with a tax ID (AC9)', () => {
    expect(
      validateBusinessDetails({ ...complete, region: 'CA-ON', taxId: 'CA 8231 5567 RT0001' }).ok,
    ).toBe(true);
  });

  it('reports every missing required field by key', () => {
    const result = validateBusinessDetails({ region: 'US-OR' } as BusinessDetailsInput);
    expect(Object.keys(result.errors).sort()).toEqual(
      [
        'address',
        'bankAccount',
        'bankStatement',
        'businessName',
        'contactEmail',
        'contactName',
        'contactPhone',
        'governmentId',
      ].sort(),
    );
  });

  it('rejects an unknown region and a malformed email', () => {
    const result = validateBusinessDetails({ ...complete, region: '', contactEmail: 'nope' });
    expect(result.errors.region).toBeDefined();
    expect(result.errors.contactEmail).toBeDefined();
  });
});
