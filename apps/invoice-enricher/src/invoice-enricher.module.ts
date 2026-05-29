import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule } from '@nestjs/config';
import { kafkaConfig, databaseConfig } from '@app/config';
import { DatabaseModule } from '@app/database';
import { MessagingModule } from '@app/messaging';
import { InvoiceItemEnrichmentRequestedConsumer } from './consumers/invoice-item-enrichment-requested.consumer.js';
import { EnrichInvoiceItemHandler } from './commands/enrich-invoice-item.handler.js';
import { CandidateContextLoaderService } from './services/candidate-context-loader.service.js';
import { InvoiceDraftValidatorService } from './services/invoice-draft-validator.service.js';
import { InvoiceDraftBuilderService } from './services/invoice-draft-builder.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [kafkaConfig, databaseConfig] }),
    CqrsModule,
    DatabaseModule,
    MessagingModule,
  ],
  controllers: [InvoiceItemEnrichmentRequestedConsumer],
  providers: [
    EnrichInvoiceItemHandler,
    CandidateContextLoaderService,
    InvoiceDraftValidatorService,
    InvoiceDraftBuilderService,
  ],
})
export class InvoiceEnricherModule {}
