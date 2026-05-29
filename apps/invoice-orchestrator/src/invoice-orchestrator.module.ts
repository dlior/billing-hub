import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule } from '@nestjs/config';
import { kafkaConfig, databaseConfig } from '@app/config';
import { DatabaseModule } from '@app/database';
import { MessagingModule } from '@app/messaging';
import { InvoiceBatchRequestedConsumer } from './consumers/invoice-batch-requested.consumer.js';
import { InvoiceItemCreatedConsumer } from './consumers/invoice-item-created.consumer.js';
import { InvoiceItemFailedConsumer } from './consumers/invoice-item-failed.consumer.js';
import { AcceptInvoiceBatchHandler } from './commands/accept-invoice-batch.handler.js';
import { MarkInvoiceItemCreatedHandler } from './commands/mark-invoice-item-created.handler.js';
import { MarkInvoiceItemFailedHandler } from './commands/mark-invoice-item-failed.handler.js';

const CommandHandlers = [AcceptInvoiceBatchHandler, MarkInvoiceItemCreatedHandler, MarkInvoiceItemFailedHandler];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [kafkaConfig, databaseConfig] }),
    CqrsModule,
    DatabaseModule,
    MessagingModule,
  ],
  controllers: [InvoiceBatchRequestedConsumer, InvoiceItemCreatedConsumer, InvoiceItemFailedConsumer],
  providers: CommandHandlers,
})
export class InvoiceOrchestratorModule {}
