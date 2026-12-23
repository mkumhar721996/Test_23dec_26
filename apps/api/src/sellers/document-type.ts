export type AllowedContentType = 'application/pdf' | 'image/jpeg' | 'image/png';

const SIGNATURES: Array<{ type: AllowedContentType; bytes: number[] }> = [
  { type: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

/** The content type of an upload from its magic bytes; undefined unless PDF, JPEG or PNG. */
export function sniffContentType(buffer: Buffer): AllowedContentType | undefined {
  return SIGNATURES.find((s) => s.bytes.every((b, i) => buffer[i] === b))?.type;
}
