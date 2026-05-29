import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateErpInvoiceCommand } from './create-erp-invoice.command.js';
import { InvoiceDraftRepository, ExternalInvoiceRefRepository, IdempotencyRepository } from '@app/database';
import { KafkaEventPublisher } from '@app/messaging';
import { KafkaTopics } from '@app/contracts';
import { ERP_INVOICE_CLIENT, mapErpError } from '@app/erp';
import type { ErpInvoiceClient } from '@app/erp';
import { ErpInvoiceMapperService } from '../services/erp-invoice-mapper.service.js';

const CONSUMER_NAME = 'erp-invoice-worker';

@CommandHandler(CreateErpInvoiceCommand)
export class CreateErpInvoiceHandler implements ICommandHandler<CreateErpInvoiceCommand> {
  constructor(
    private readonly drafts: InvoiceDraftRepository,
    private readonly externalRefs: ExternalInvoiceRefRepository,
    private readonly idempotency: IdempotencyRepository,
    private readonly kafka: KafkaEventPublisher,
    private readonly mapper: ErpInvoiceMapperService,
    @Inject(ERP_INVOICE_CLIENT) private readonly erp: ErpInvoiceClient,
  ) {}

  async execute(command: CreateErpInvoiceCommand): Promise<void> {
    if (await this.idempotency.exists(CONSUMER_NAME, command.eventId)) return;

    const existingRef = await this.externalRefs.findByItemId(command.itemId);
    if (existingRef) {
      await this.publishCreated(command, existingRef.externalInvoiceId, existingRef.externalInvoiceNumber);
      return;
    }

    const draft = await this.drafts.getById(command.draftId);
    const input = this.mapper.toCreateInvoiceInput(draft, {
      externalId: `billing-hub:${command.itemId}`,
    });

    try {
      const result = await this.erp.createInvoice(input);
      await this.externalRefs.saveCreated({
        itemId: command.itemId,
        draftId: command.draftId,
        externalSystem: 'erp',
        externalInvoiceId: result.externalInvoiceId,
        externalInvoiceNumber: result.externalInvoiceNumber,
      });
      await this.publishCreated(command, result.externalInvoiceId, result.externalInvoiceNumber);
      await this.idempotency.record(CONSUMER_NAME, command.eventId, 'InvoiceItemEnriched');
    } catch (error) {
      const mapped = mapErpError(error);
      if (mapped.retryable) throw error;
      await this.publishFailed(command, mapped.reasonCode, mapped.message);
    }
  }

  private async publishCreated(
    command: CreateErpInvoiceCommand,
    externalInvoiceId: string,
    externalInvoiceNumber?: string,
  ): Promise<void> {
    await this.kafka.publish(KafkaTopics.ITEM_CREATED, command.itemId, {
      eventId: randomUUID(),
      eventType: 'InvoiceItemCreated',
      schemaVersion: 1,
      correlationId: command.correlationId,
      causationId: command.eventId,
      occurredAt: new Date().toISOString(),
      payload: {
        batchId: command.batchId,
        itemId: command.itemId,
        draftId: command.draftId,
        externalSystem: 'erp',
        externalInvoiceId,
        externalInvoiceNumber,
      },
    });
  }

  private async publishFailed(command: CreateErpInvoiceCommand, reasonCode: string, message: string): Promise<void> {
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
        stage: 'erp_creation',
        reasonCode,
        message,
        retryable: false,
      },
    });
  }
}
