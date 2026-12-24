import {
  Body,
  Controller,
  Get,
  Header,
  Inject,
  Param,
  Post,
  StreamableFile,
  UploadedFiles,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Actor } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { CurrentActor } from '../auth/current-actor.decorator';
import { DocumentService } from './document.service';
import { InvalidTransitionFilter } from './invalid-transition.filter';
import { listRegions } from './tax-regions';
import {
  VerificationService,
  type SubmissionFiles,
  type SubmissionInput,
  type UploadedFile,
} from './verification.service';

type UploadedFields = { governmentId?: UploadedFile[]; bankStatement?: UploadedFile[] };

@Controller()
@UseGuards(ActorGuard)
@UseFilters(InvalidTransitionFilter)
export class SellersController {
  constructor(
    @Inject(VerificationService) private readonly verification: VerificationService,
    @Inject(DocumentService) private readonly documents_: DocumentService,
  ) {}

  @Get('sellers/regions')
  regions() {
    return listRegions();
  }

  @Get('sellers/me/verification')
  status(@CurrentActor() actor: Actor) {
    return this.verification.getStatus(actor);
  }

  @Post('sellers/me/verification')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'governmentId', maxCount: 1 },
        { name: 'bankStatement', maxCount: 1 },
      ],
      { limits: { fileSize: 10 * 1024 * 1024 } },
    ),
  )
  submit(
    @CurrentActor() actor: Actor,
    @Body() body: SubmissionInput,
    @UploadedFiles() files: UploadedFields,
  ) {
    const upload: SubmissionFiles = {
      governmentId: files?.governmentId?.[0],
      bankStatement: files?.bankStatement?.[0],
    };
    return this.verification.submit(actor, body, upload);
  }

  @Get('sellers/me/documents')
  async documents(@CurrentActor() actor: Actor) {
    return {
      storageReview: process.env.STORAGE_SECURITY_REVIEW === 'approved' ? 'approved' : 'pending',
      documents: await this.documents_.list(actor, new Date()),
    };
  }

  @Get('documents/:id/content')
  @Header('X-Content-Type-Options', 'nosniff')
  async content(@CurrentActor() actor: Actor, @Param('id') id: string) {
    const { bytes, contentType } = await this.documents_.view(actor, id, new Date());
    return new StreamableFile(bytes, { type: contentType, disposition: 'attachment' });
  }
}
