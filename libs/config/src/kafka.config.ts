import { registerAs } from '@nestjs/config';

export const kafkaConfig = registerAs('kafka', () => ({
  brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
  clientId: process.env.KAFKA_CLIENT_ID ?? 'billing-hub',
  groupId: process.env.KAFKA_GROUP_ID,
}));

export interface KafkaAppConfig {
  brokers: string[];
  clientId: string;
  groupId?: string;
}
