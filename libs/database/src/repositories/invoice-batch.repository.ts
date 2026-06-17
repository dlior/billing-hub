import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { InvoiceBatchEntity } from '../entities/invoice-batch.entity.js';
import { InvoiceBatchItemEntity } from '../entities/invoice-batch-item.entity.js';
import { InvoiceBatchStatus, InvoiceBatchItemStatus } from '../enums.js';
import type { SelectedInvoiceCandidate } from '@app/contracts';

export interface CreateBatchInput {
  idempotencyKey: string;
  requestedBy: string;
  correlationId: string;
  candidates: SelectedInvoiceCandidate[];
}

@Injectable()
export class InvoiceBatchRepository {
  constructor(
    @InjectRepository(InvoiceBatchEntity)
    private readonly batches: Repository<InvoiceBatchEntity>,
    @InjectRepository(InvoiceBatchItemEntity)
    private readonly items: Repository<InvoiceBatchItemEntity>,
  ) {}

  async findByIdempotencyKey(key: string): Promise<InvoiceBatchEntity | null> {
    return this.batches.findOne({ where: { idempotencyKey: key } });
  }

  async findById(id: string): Promise<InvoiceBatchEntity | null> {
    return this.batches.findOne({ where: { id }, relations: { items: true } });
  }

  async createRequestedBatch(input: CreateBatchInput): Promise<InvoiceBatchEntity> {
    const batchId = randomUUID();
    const batch = this.batches.create({
      id: batchId,
      idempotencyKey: input.idempotencyKey,
      requestedBy: input.requestedBy,
      correlationId: input.correlationId,
      status: InvoiceBatchStatus.Requested,
    });

    const itemEntities = input.candidates.map((c) => {
      return this.items.create({
        id: randomUUID(),
        batchId,
        candidateId: c.candidateId,
        customerId: c.customerId,
        installmentId: c.installmentId,
        amountMinor: c.amountMinor,
        currency: c.currency,
        dueDate: c.dueDate,
        status: InvoiceBatchItemStatus.Requested,
      });
    });

    batch.items = itemEntities;
    return this.batches.save(batch);
  }

  async accept(batchId: string): Promise<InvoiceBatchEntity> {
    await this.batches.update(batchId, { status: InvoiceBatchStatus.Accepted });
    return this.batches.findOneOrFail({ where: { id: batchId }, relations: { items: true } });
  }

  async markProcessing(batchId: string): Promise<void> {
    await this.batches.update(batchId, { status: InvoiceBatchStatus.Processing });
  }

  async checkAndCompleteBatch(batchId: string): Promise<void> {
    const items = await this.items.find({ where: { batchId } });
    const allTerminal = items.every(
      (i) => i.status === InvoiceBatchItemStatus.Created || i.status === InvoiceBatchItemStatus.Failed,
    );
    if (!allTerminal) return;

    const allCreated = items.every((i) => i.status === InvoiceBatchItemStatus.Created);
    const allFailed = items.every((i) => i.status === InvoiceBatchItemStatus.Failed);

    let finalStatus: InvoiceBatchStatus;
    if (allCreated) finalStatus = InvoiceBatchStatus.Completed;
    else if (allFailed) finalStatus = InvoiceBatchStatus.Failed;
    else finalStatus = InvoiceBatchStatus.CompletedWithFailures;

    await this.batches.update(batchId, { status: finalStatus });
  }
}
