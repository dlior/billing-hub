import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceBatchItemEntity } from '@app/database';

export interface CandidateContext {
  candidateId: string;
  customerId: string;
  installmentId: string;
  amountMinor: number;
  currency: string;
  dueDate: string;
  batchId: string;
  itemId: string;
}

@Injectable()
export class CandidateContextLoaderService {
  constructor(
    @InjectRepository(InvoiceBatchItemEntity)
    private readonly items: Repository<InvoiceBatchItemEntity>,
  ) {}

  async load(itemId: string): Promise<CandidateContext> {
    const item = await this.items.findOneOrFail({ where: { id: itemId } });
    return {
      candidateId: item.candidateId,
      customerId: item.customerId,
      installmentId: item.installmentId,
      amountMinor: item.amountMinor,
      currency: item.currency,
      dueDate: item.dueDate,
      batchId: item.batchId,
      itemId: item.id,
    };
  }
}
