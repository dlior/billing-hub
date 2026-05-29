import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { KafkaEventPublisher } from './kafka-event-publisher.js';

@Module({
  imports: [ConfigModule],
  providers: [KafkaEventPublisher],
  exports: [KafkaEventPublisher],
})
export class MessagingModule {}
