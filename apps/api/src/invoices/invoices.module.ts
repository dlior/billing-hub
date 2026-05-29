import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { DatabaseModule } from '@app/database';
import { MessagingModule } from '@app/messaging';
import { InvoiceCandidatesController } from './controllers/invoice-candidates.controller.js';
import { InvoiceBatchesController } from './controllers/invoice-batches.controller.js';
import { FindInvoiceCandidatesHandler } from './queries/find-invoice-candidates.handler.js';
import { GetInvoiceBatchHandler } from './queries/get-invoice-batch.handler.js';
import { CreateInvoiceBatchHandler } from './commands/create-invoice-batch.handler.js';

const QueryHandlers = [FindInvoiceCandidatesHandler, GetInvoiceBatchHandler];
const CommandHandlers = [CreateInvoiceBatchHandler];

@Module({
  imports: [CqrsModule, DatabaseModule, MessagingModule],
  controllers: [InvoiceCandidatesController, InvoiceBatchesController],
  providers: [...QueryHandlers, ...CommandHandlers],
})
export class InvoicesModule {}
