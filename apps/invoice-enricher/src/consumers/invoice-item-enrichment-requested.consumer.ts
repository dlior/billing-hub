import { Controller } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@app/contracts';
import type { EventEnvelope, InvoiceItemEnrichmentRequestedPayload } from '@app/contracts';
import { EnrichInvoiceItemCommand } from '../commands/enrich-invoice-item.command.js';

@Controller()
export class InvoiceItemEnrichmentRequestedConsumer {
  constructor(private readonly commandBus: CommandBus) {}

  @MessagePattern(KafkaTopics.ITEM_ENRICHMENT_REQUESTED)
  async handle(@Payload() envelope: EventEnvelope<InvoiceItemEnrichmentRequestedPayload>): Promise<void> {
    await this.commandBus.execute(
      new EnrichInvoiceItemCommand(
        envelope.payload.batchId,
        envelope.payload.itemId,
        envelope.payload.candidateId,
        envelope.eventId,
        envelope.correlationId,
      ),
    );
  }
}
