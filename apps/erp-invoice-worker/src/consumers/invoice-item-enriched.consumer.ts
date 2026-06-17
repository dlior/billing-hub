import { Controller } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@app/contracts';
import type { EventEnvelope, InvoiceItemEnrichedPayload } from '@app/contracts';
import { CreateErpInvoiceCommand } from '../commands/create-erp-invoice.command.js';

@Controller()
export class InvoiceItemEnrichedConsumer {
  constructor(private readonly commandBus: CommandBus) {}

  @MessagePattern(KafkaTopics.ITEM_ENRICHED)
  async handle(@Payload() envelope: EventEnvelope<InvoiceItemEnrichedPayload>): Promise<void> {
    await this.commandBus.execute(
      new CreateErpInvoiceCommand(
        envelope.payload.batchId,
        envelope.payload.itemId,
        envelope.payload.draftId,
        envelope.eventId,
        envelope.correlationId,
      ),
    );
  }
}
