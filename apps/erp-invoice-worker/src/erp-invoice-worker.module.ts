import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule } from '@nestjs/config';
import { kafkaConfig, databaseConfig } from '@app/config';
import { DatabaseModule } from '@app/database';
import { MessagingModule } from '@app/messaging';
import { ErpModule } from '@app/erp';
import { InvoiceItemEnrichedConsumer } from './consumers/invoice-item-enriched.consumer.js';
import { CreateErpInvoiceHandler } from './commands/create-erp-invoice.handler.js';
import { ErpInvoiceMapperService } from './services/erp-invoice-mapper.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [kafkaConfig, databaseConfig] }),
    CqrsModule,
    DatabaseModule,
    MessagingModule,
    ErpModule,
  ],
  controllers: [InvoiceItemEnrichedConsumer],
  providers: [CreateErpInvoiceHandler, ErpInvoiceMapperService],
})
export class ErpInvoiceWorkerModule {}
