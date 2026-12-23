export type Region = { code: string; name: string; taxRegistration: boolean };

const REGIONS: Region[] = [
  { code: 'US-OR', name: 'Oregon, United States', taxRegistration: false },
  { code: 'CA-ON', name: 'Ontario, Canada', taxRegistration: true },
];

export function listRegions(): Region[] {
  return REGIONS.map((r) => ({ ...r }));
}

export function taxRegistrationApplies(regionCode: string): boolean {
  return REGIONS.find((r) => r.code === regionCode)?.taxRegistration ?? false;
}
