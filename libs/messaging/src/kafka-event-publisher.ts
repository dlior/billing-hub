import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Producer } from 'kafkajs';
import type { EventEnvelope } from '@app/contracts';

export const KAFKA_PUBLISHER = 'KAFKA_PUBLISHER';

@Injectable()
export class KafkaEventPublisher implements OnModuleInit, OnModuleDestroy {
  private producer: Producer;

  constructor(private readonly config: ConfigService) {
    const kafka = new Kafka({
      clientId: config.get<string>('kafka.clientId') ?? 'billing-hub',
      brokers: config.get<string[]>('kafka.brokers') ?? ['localhost:9092'],
    });
    this.producer = kafka.producer();
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer.disconnect();
  }

  async publish<TPayload>(topic: string, key: string, event: EventEnvelope<TPayload>): Promise<void> {
    await this.producer.send({
      topic,
      messages: [{ key, value: JSON.stringify(event) }],
    });
  }
}
