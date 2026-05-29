import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { NotFoundException } from '@nestjs/common';
import { GetInvoiceBatchQuery } from './get-invoice-batch.query.js';
import { InvoiceBatchRepository } from '@app/database';

@QueryHandler(GetInvoiceBatchQuery)
export class GetInvoiceBatchHandler implements IQueryHandler<GetInvoiceBatchQuery> {
  constructor(private readonly batches: InvoiceBatchRepository) {}

  async execute(query: GetInvoiceBatchQuery) {
    const batch = await this.batches.findById(query.batchId);
    if (!batch) throw new NotFoundException(`Batch ${query.batchId} not found`);

    return {
      batchId: batch.id,
      status: batch.status,
      requestedBy: batch.requestedBy,
      createdAt: batch.createdAt,
      items: batch.items?.map((item) => ({
        itemId: item.id,
        candidateId: item.candidateId,
        status: item.status,
        failureReasonCode: item.failureReasonCode,
        failureMessage: item.failureMessage,
      })),
    };
  }
}
