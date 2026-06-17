import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { InvoiceOrchestratorModule } from './invoice-orchestrator.module.js';

async function bootstrap() {
  const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',');
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(InvoiceOrchestratorModule, {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: process.env.KAFKA_CLIENT_ID ?? 'billing-hub-invoice-orchestrator',
        brokers,
      },
      consumer: {
        groupId: process.env.KAFKA_GROUP_ID ?? 'billing-hub.invoice-orchestrator',
      },
    },
  });
  await app.listen();
}
void bootstrap();
