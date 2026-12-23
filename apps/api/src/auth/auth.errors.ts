import { HttpException } from '@nestjs/common';

/** An HTTP error whose body carries a stable `code` the Web App maps to copy. */
export function authError(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
): HttpException {
  return new HttpException({ code, message, ...extra }, status);
}
