import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { randomUUID } from 'crypto';
import { EnrichInvoiceItemCommand } from './enrich-invoice-item.command.js';
import { InvoiceDraftRepository, IdempotencyRepository } from '@app/database';
import { KafkaEventPublisher } from '@app/messaging';
import { KafkaTopics } from '@app/contracts';
import { CandidateContextLoaderService } from '../services/candidate-context-loader.service.js';
import { InvoiceDraftValidatorService } from '../services/invoice-draft-validator.service.js';
import { InvoiceDraftBuilderService } from '../services/invoice-draft-builder.service.js';

const CONSUMER_NAME = 'invoice-enricher';

@CommandHandler(EnrichInvoiceItemCommand)
export class EnrichInvoiceItemHandler implements ICommandHandler<EnrichInvoiceItemCommand> {
  constructor(
    private readonly drafts: InvoiceDraftRepository,
    private readonly idempotency: IdempotencyRepository,
    private readonly kafka: KafkaEventPublisher,
    private readonly loader: CandidateContextLoaderService,
    private readonly validator: InvoiceDraftValidatorService,
    private readonly builder: InvoiceDraftBuilderService,
  ) {}

  async execute(command: EnrichInvoiceItemCommand): Promise<void> {
    if (await this.idempotency.exists(CONSUMER_NAME, command.eventId)) return;

    const existingDraft = await this.drafts.findByItemId(command.itemId);
    if (existingDraft) {
      await this.publishEnriched(command, existingDraft.id);
      return;
    }

    const context = await this.loader.load(command.itemId);
    const validation = this.validator.validate(context);

    if (!validation.ok) {
      await this.publishFailed(command, validation.reasonCode!, validation.message!);
      return;
    }

    const draft = this.builder.build(context);
    await this.drafts.save(draft);
    await this.publishEnriched(command, draft.id);
    await this.idempotency.record(CONSUMER_NAME, command.eventId, 'InvoiceItemEnrichmentRequested');
  }

  private async publishEnriched(command: EnrichInvoiceItemCommand, draftId: string): Promise<void> {
    await this.kafka.publish(KafkaTopics.ITEM_ENRICHED, command.itemId, {
      eventId: randomUUID(),
      eventType: 'InvoiceItemEnriched',
      schemaVersion: 1,
      correlationId: command.correlationId,
      causationId: command.eventId,
      occurredAt: new Date().toISOString(),
      payload: {
        batchId: command.batchId,
        itemId: command.itemId,
        draftId,
      },
    });
  }

  private async publishFailed(command: EnrichInvoiceItemCommand, reasonCode: string, message: string): Promise<void> {
    await this.kafka.publish(KafkaTopics.ITEM_FAILED, command.itemId, {
      eventId: randomUUID(),
      eventType: 'InvoiceItemFailed',
      schemaVersion: 1,
      correlationId: command.correlationId,
      causationId: command.eventId,
      occurredAt: new Date().toISOString(),
      payload: {
        batchId: command.batchId,
        itemId: command.itemId,
        stage: 'enrichment',
        reasonCode,
        message,
        retryable: false,
      },
    });
  }
}
