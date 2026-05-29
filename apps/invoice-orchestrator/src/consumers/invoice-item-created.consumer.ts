import { Controller } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@app/contracts';
import type { EventEnvelope, InvoiceItemCreatedPayload } from '@app/contracts';
import { MarkInvoiceItemCreatedCommand } from '../commands/mark-invoice-item-created.command.js';

@Controller()
export class InvoiceItemCreatedConsumer {
  constructor(private readonly commandBus: CommandBus) {}

  @MessagePattern(KafkaTopics.ITEM_CREATED)
  async handle(@Payload() envelope: EventEnvelope<InvoiceItemCreatedPayload>): Promise<void> {
    await this.commandBus.execute(
      new MarkInvoiceItemCreatedCommand(
        envelope.payload.batchId,
        envelope.payload.itemId,
        envelope.eventId,
        envelope.correlationId,
      ),
    );
  }
}
