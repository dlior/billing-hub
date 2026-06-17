import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { randomUUID } from 'crypto';
import { MarkInvoiceItemFailedCommand } from './mark-invoice-item-failed.command.js';
import {
  InvoiceBatchRepository,
  InvoiceBatchItemRepository,
  IdempotencyRepository,
  InvoiceBatchStatus,
} from '@app/database';
import { KafkaEventPublisher } from '@app/messaging';
import { KafkaTopics } from '@app/contracts';

const CONSUMER_NAME = 'invoice-orchestrator';

@CommandHandler(MarkInvoiceItemFailedCommand)
export class MarkInvoiceItemFailedHandler implements ICommandHandler<MarkInvoiceItemFailedCommand> {
  constructor(
    private readonly batches: InvoiceBatchRepository,
    private readonly items: InvoiceBatchItemRepository,
    private readonly idempotency: IdempotencyRepository,
    private readonly kafka: KafkaEventPublisher,
  ) {}

  async execute(command: MarkInvoiceItemFailedCommand): Promise<void> {
    if (await this.idempotency.exists(CONSUMER_NAME, command.eventId)) return;

    await this.items.markFailed(command.itemId, command.reasonCode, command.message);
    await this.batches.checkAndCompleteBatch(command.batchId);

    const batch = await this.batches.findById(command.batchId);
    if (!batch) return;

    const completedStatuses = [
      InvoiceBatchStatus.Completed,
      InvoiceBatchStatus.CompletedWithFailures,
      InvoiceBatchStatus.Failed,
    ];

    if (completedStatuses.includes(batch.status)) {
      const topicMap: Record<string, string> = {
        [InvoiceBatchStatus.Completed]: KafkaTopics.BATCH_COMPLETED,
        [InvoiceBatchStatus.CompletedWithFailures]: KafkaTopics.BATCH_COMPLETED_WITH_FAILURES,
        [InvoiceBatchStatus.Failed]: KafkaTopics.BATCH_FAILED,
      };
      const topic = topicMap[batch.status];
      if (topic) {
        await this.kafka.publish(topic, batch.id, {
          eventId: randomUUID(),
          eventType: batch.status,
          schemaVersion: 1,
          correlationId: command.correlationId,
          causationId: command.eventId,
          occurredAt: new Date().toISOString(),
          payload: { batchId: batch.id },
        });
      }
    }

    await this.idempotency.record(CONSUMER_NAME, command.eventId, 'InvoiceItemFailed');
  }
}
