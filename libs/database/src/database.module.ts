import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { InvoiceBatchEntity } from './entities/invoice-batch.entity.js';
import { InvoiceBatchItemEntity } from './entities/invoice-batch-item.entity.js';
import { InvoiceDraftEntity } from './entities/invoice-draft.entity.js';
import { ExternalInvoiceRefEntity } from './entities/external-invoice-ref.entity.js';
import { IdempotencyRecordEntity } from './entities/idempotency-record.entity.js';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { InvoiceBatchRepository } from './repositories/invoice-batch.repository.js';
import { InvoiceBatchItemRepository } from './repositories/invoice-batch-item.repository.js';
import { InvoiceDraftRepository } from './repositories/invoice-draft.repository.js';
import { ExternalInvoiceRefRepository } from './repositories/external-invoice-ref.repository.js';
import { IdempotencyRepository } from './repositories/idempotency.repository.js';

export const DATABASE_ENTITIES = [
  InvoiceBatchEntity,
  InvoiceBatchItemEntity,
  InvoiceDraftEntity,
  ExternalInvoiceRefEntity,
  IdempotencyRecordEntity,
  OutboxEventEntity,
];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('database.url') ?? 'sqlite:./data/billing-hub.sqlite';
        const dbPath = url.replace(/^sqlite:/, '');
        return {
          type: 'better-sqlite3',
          database: dbPath,
          entities: DATABASE_ENTITIES,
          synchronize: true,
        };
      },
    }),
    TypeOrmModule.forFeature(DATABASE_ENTITIES),
  ],
  providers: [
    InvoiceBatchRepository,
    InvoiceBatchItemRepository,
    InvoiceDraftRepository,
    ExternalInvoiceRefRepository,
    IdempotencyRepository,
  ],
  exports: [
    TypeOrmModule,
    InvoiceBatchRepository,
    InvoiceBatchItemRepository,
    InvoiceDraftRepository,
    ExternalInvoiceRefRepository,
    IdempotencyRepository,
  ],
})
export class DatabaseModule {}
