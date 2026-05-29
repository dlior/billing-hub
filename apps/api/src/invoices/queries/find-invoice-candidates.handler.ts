import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindInvoiceCandidatesQuery } from './find-invoice-candidates.query.js';
import { InvoiceBatchItemEntity } from '@app/database';
import type { InvoiceCandidateResponse } from '@app/contracts';

@QueryHandler(FindInvoiceCandidatesQuery)
export class FindInvoiceCandidatesHandler implements IQueryHandler<FindInvoiceCandidatesQuery> {
  constructor(
    @InjectRepository(InvoiceBatchItemEntity)
    private readonly items: Repository<InvoiceBatchItemEntity>,
  ) {}

  async execute(query: FindInvoiceCandidatesQuery): Promise<InvoiceCandidateResponse[]> {
    const qb = this.items.createQueryBuilder('item');

    if (query.fromDate) qb.andWhere('item.dueDate >= :fromDate', { fromDate: query.fromDate });
    if (query.toDate) qb.andWhere('item.dueDate <= :toDate', { toDate: query.toDate });

    const items = await qb.getMany();

    return items.map((item) => ({
      candidateId: item.candidateId,
      customerId: item.customerId,
      installmentId: item.installmentId,
      amountMinor: item.amountMinor,
      currency: item.currency,
      dueDate: item.dueDate,
      accountId: query.accountId ?? '',
    }));
  }
}
