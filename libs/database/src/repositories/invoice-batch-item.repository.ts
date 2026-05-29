import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceBatchItemEntity } from '../entities/invoice-batch-item.entity.js';
import { InvoiceBatchItemStatus } from '../enums.js';

@Injectable()
export class InvoiceBatchItemRepository {
  constructor(
    @InjectRepository(InvoiceBatchItemEntity)
    private readonly items: Repository<InvoiceBatchItemEntity>,
  ) {}

  async findByBatchId(batchId: string): Promise<InvoiceBatchItemEntity[]> {
    return this.items.find({ where: { batchId } });
  }

  async markEnrichmentRequested(batchId: string): Promise<InvoiceBatchItemEntity[]> {
    await this.items.update({ batchId }, { status: InvoiceBatchItemStatus.EnrichmentRequested });
    return this.items.find({ where: { batchId } });
  }

  async markEnriched(itemId: string): Promise<void> {
    await this.items.update(itemId, { status: InvoiceBatchItemStatus.Enriched });
  }

  async markCreated(itemId: string): Promise<void> {
    await this.items.update(itemId, { status: InvoiceBatchItemStatus.Created });
  }

  async markFailed(itemId: string, reasonCode: string, message: string): Promise<void> {
    await this.items.update(itemId, {
      status: InvoiceBatchItemStatus.Failed,
      failureReasonCode: reasonCode,
      failureMessage: message,
    });
  }
}
