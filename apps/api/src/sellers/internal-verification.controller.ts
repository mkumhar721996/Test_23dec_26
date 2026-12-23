import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UnprocessableEntityException,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import type { CheckResult } from './document-checker';
import { InternalTokenGuard } from './internal-token.guard';
import { InvalidTransitionFilter } from './invalid-transition.filter';
import { VerificationService } from './verification.service';

const KINDS = ['government_id', 'bank_statement'];

function validResult(body: CheckResult): boolean {
  switch (body?.outcome) {
    case 'pass':
      return true;
    case 'fail':
      return Array.isArray(body.reasons);
    case 'unreadable':
      return KINDS.includes(body.kind);
    default:
      return false;
  }
}

/** Endpoints for the Background Worker (ADR-0003): it has no database access. */
@Controller('internal/verifications')
@UseGuards(InternalTokenGuard)
@UseFilters(InvalidTransitionFilter)
export class InternalVerificationController {
  constructor(@Inject(VerificationService) private readonly verification: VerificationService) {}

  @Get('pending')
  pending() {
    return this.verification.listPendingChecks();
  }

  @Post(':sellerId/result')
  async result(@Param('sellerId') sellerId: string, @Body() body: CheckResult) {
    if (!validResult(body)) {
      throw new UnprocessableEntityException({ errors: { outcome: 'Send pass, fail or unreadable.' } });
    }
    await this.verification.recordCheckResult(sellerId, body);
    return { ok: true };
  }
}
