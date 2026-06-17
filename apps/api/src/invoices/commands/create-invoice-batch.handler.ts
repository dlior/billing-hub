import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { randomUUID } from 'crypto';
import { CreateInvoiceBatchCommand, CreateInvoiceBatchResult } from './create-invoice-batch.command.js';
import { InvoiceBatchRepository } from '@app/database';
import { KafkaEventPublisher } from '@app/messaging';
import { KafkaTopics } from '@app/contracts';

@CommandHandler(CreateInvoiceBatchCommand)
export class CreateInvoiceBatchHandler implements ICommandHandler<CreateInvoiceBatchCommand> {
  constructor(
    private readonly batches: InvoiceBatchRepository,
    private readonly kafka: KafkaEventPublisher,
  ) {}

  async execute(command: CreateInvoiceBatchCommand): Promise<CreateInvoiceBatchResult> {
    const existing = await this.batches.findByIdempotencyKey(command.idempotencyKey);
    if (existing) return { batchId: existing.id, status: existing.status };

    const batch = await this.batches.createRequestedBatch({
      idempotencyKey: command.idempotencyKey,
      requestedBy: command.requestedBy,
      correlationId: command.correlationId,
      candidates: command.candidates,
    });

    await this.kafka.publish(KafkaTopics.BATCH_REQUESTED, batch.id, {
      eventId: randomUUID(),
      eventType: 'InvoiceBatchRequested',
      schemaVersion: 1,
      correlationId: command.correlationId,
      causationId: command.idempotencyKey,
      occurredAt: new Date().toISOString(),
      payload: { batchId: batch.id },
    });

    return { batchId: batch.id, status: batch.status };
  }
}
