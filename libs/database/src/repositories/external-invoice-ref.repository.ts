import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { ExternalInvoiceRefEntity } from '../entities/external-invoice-ref.entity.js';

export interface SaveExternalRefInput {
  itemId: string;
  draftId: string;
  externalSystem: string;
  externalInvoiceId: string;
  externalInvoiceNumber?: string;
}

@Injectable()
export class ExternalInvoiceRefRepository {
  constructor(
    @InjectRepository(ExternalInvoiceRefEntity)
    private readonly refs: Repository<ExternalInvoiceRefEntity>,
  ) {}

  async findByItemId(itemId: string): Promise<ExternalInvoiceRefEntity | null> {
    return this.refs.findOne({ where: { itemId } });
  }

  async saveCreated(input: SaveExternalRefInput): Promise<ExternalInvoiceRefEntity> {
    const ref = this.refs.create({ id: randomUUID(), ...input });
    return this.refs.save(ref);
  }
}
