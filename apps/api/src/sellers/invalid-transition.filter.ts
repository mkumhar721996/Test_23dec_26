import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { InvalidTransitionError } from './verification-state';

/** A transition the state machine refuses is a conflict with the seller's current state. */
@Catch(InvalidTransitionError)
export class InvalidTransitionFilter implements ExceptionFilter {
  catch(error: InvalidTransitionError, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<{ status(code: number): { json(body: unknown): void } }>()
      .status(409)
      .json({ statusCode: 409, error: 'Conflict', message: error.message });
  }
}
