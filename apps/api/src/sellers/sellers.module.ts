import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { ACTOR_RESOLVER } from '../auth/actor';
import { ActorGuard } from '../auth/actor.guard';
import { DevHeaderActorResolver } from '../auth/dev-header-actor.resolver';
import { DOCUMENT_STORE } from './document-store';
import { DocumentService } from './document.service';
import { EncryptedFileDocumentStore } from './encrypted-file-document-store';
import { InMemorySellerRepository } from './in-memory-seller.repository';
import { INTERNAL_API_TOKEN, InternalTokenGuard } from './internal-token.guard';
import { InternalVerificationController } from './internal-verification.controller';
import { PgSellerRepository } from './pg-seller.repository';
import { PlatformVerificationController } from './platform-verification.controller';
import { SELLER_REPOSITORY, type SellerRepository } from './seller.repository';
import { SellersController } from './sellers.controller';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { VERIFICATION_OPTIONS, VerificationService } from './verification.service';

@Module({
  controllers: [
    SellersController,
    StaffController,
    InternalVerificationController,
    PlatformVerificationController,
  ],
  providers: [
    {
      provide: SELLER_REPOSITORY,
      useFactory: (): SellerRepository =>
        process.env.DATABASE_URL
          ? new PgSellerRepository(new Pool({ connectionString: process.env.DATABASE_URL }))
          : new InMemorySellerRepository(),
    },
    {
      provide: DOCUMENT_STORE,
      useFactory: () => {
        const key = process.env.DOCUMENT_ENCRYPTION_KEY;
        if (!key) throw new Error('DOCUMENT_ENCRYPTION_KEY is not set.');
        return new EncryptedFileDocumentStore(
          process.env.DOCUMENT_STORAGE_DIR ?? './data/documents',
          key,
        );
      },
    },
    {
      provide: ACTOR_RESOLVER,
      inject: [SELLER_REPOSITORY],
      useFactory: (repo: SellerRepository) =>
        new DevHeaderActorResolver(repo, process.env.ALLOW_DEV_ACTOR === 'true'),
    },
    {
      provide: VERIFICATION_OPTIONS,
      useFactory: () => ({
        timeoutMinutes: Number(process.env.VERIFICATION_TIMEOUT_MINUTES ?? 30),
      }),
    },
    { provide: INTERNAL_API_TOKEN, useFactory: () => process.env.INTERNAL_API_TOKEN },
    ActorGuard,
    InternalTokenGuard,
    VerificationService,
    StaffService,
    DocumentService,
  ],
})
export class SellersModule {}
