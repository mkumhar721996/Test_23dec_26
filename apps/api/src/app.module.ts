import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { SellersModule } from './sellers/sellers.module';

@Module({
  imports: [HealthModule, SellersModule],
})
export class AppModule {}
