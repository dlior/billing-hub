import { Controller } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from '@app/contracts';
import type { EventEnvelope, InvoiceBatchRequestedPayload } from '@app/contracts';
import { AcceptInvoiceBatchCommand } from '../commands/accept-invoice-batch.command.js';

@Controller()
export class InvoiceBatchRequestedConsumer {
  constructor(private readonly commandBus: CommandBus) {}

  @MessagePattern(KafkaTopics.BATCH_REQUESTED)
  async handle(@Payload() envelope: EventEnvelope<InvoiceBatchRequestedPayload>): Promise<void> {
    await this.commandBus.execute(
      new AcceptInvoiceBatchCommand(envelope.payload.batchId, envelope.eventId, envelope.correlationId),
    );
  }
}
