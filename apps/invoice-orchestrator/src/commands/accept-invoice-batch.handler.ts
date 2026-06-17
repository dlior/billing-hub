import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { randomUUID } from 'crypto';
import { AcceptInvoiceBatchCommand } from './accept-invoice-batch.command.js';
import { InvoiceBatchRepository, InvoiceBatchItemRepository, IdempotencyRepository } from '@app/database';
import { KafkaEventPublisher } from '@app/messaging';
import { KafkaTopics } from '@app/contracts';

const CONSUMER_NAME = 'invoice-orchestrator';

@CommandHandler(AcceptInvoiceBatchCommand)
export class AcceptInvoiceBatchHandler implements ICommandHandler<AcceptInvoiceBatchCommand> {
  constructor(
    private readonly batches: InvoiceBatchRepository,
    private readonly items: InvoiceBatchItemRepository,
    private readonly idempotency: IdempotencyRepository,
    private readonly kafka: KafkaEventPublisher,
  ) {}

  async execute(command: AcceptInvoiceBatchCommand): Promise<void> {
    if (await this.idempotency.exists(CONSUMER_NAME, command.eventId)) return;

    const batch = await this.batches.accept(command.batchId);
    const enrichmentItems = await this.items.markEnrichmentRequested(batch.id);

    for (const item of enrichmentItems) {
      await this.kafka.publish(KafkaTopics.ITEM_ENRICHMENT_REQUESTED, item.id, {
        eventId: randomUUID(),
        eventType: 'InvoiceItemEnrichmentRequested',
        schemaVersion: 1,
        correlationId: command.correlationId,
        causationId: command.eventId,
        occurredAt: new Date().toISOString(),
        payload: {
          batchId: batch.id,
          itemId: item.id,
          candidateId: item.candidateId,
        },
      });
    }

    await this.batches.markProcessing(command.batchId);
    await this.idempotency.record(CONSUMER_NAME, command.eventId, 'InvoiceBatchRequested');
  }
}
