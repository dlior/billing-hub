import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BillingLogger } from './logger.service.js';

@Module({
  imports: [ConfigModule],
  providers: [BillingLogger],
  exports: [BillingLogger],
})
export class ObservabilityModule {}
