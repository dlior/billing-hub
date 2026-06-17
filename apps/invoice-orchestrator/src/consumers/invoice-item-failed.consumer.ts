import { Controller } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@app/contracts';
import type { EventEnvelope, InvoiceItemFailedPayload } from '@app/contracts';
import { MarkInvoiceItemFailedCommand } from '../commands/mark-invoice-item-failed.command.js';

@Controller()
export class InvoiceItemFailedConsumer {
  constructor(private readonly commandBus: CommandBus) {}

  @MessagePattern(KafkaTopics.ITEM_FAILED)
  async handle(@Payload() envelope: EventEnvelope<InvoiceItemFailedPayload>): Promise<void> {
    await this.commandBus.execute(
      new MarkInvoiceItemFailedCommand(
        envelope.payload.batchId,
        envelope.payload.itemId,
        envelope.payload.reasonCode,
        envelope.payload.message,
        envelope.eventId,
        envelope.correlationId,
      ),
    );
  }
}
