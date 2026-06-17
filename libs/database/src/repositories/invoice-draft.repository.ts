import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceDraftEntity } from '../entities/invoice-draft.entity.js';

@Injectable()
export class InvoiceDraftRepository {
  constructor(
    @InjectRepository(InvoiceDraftEntity)
    private readonly drafts: Repository<InvoiceDraftEntity>,
  ) {}

  async findByItemId(itemId: string): Promise<InvoiceDraftEntity | null> {
    return this.drafts.findOne({ where: { itemId } });
  }

  async getById(id: string): Promise<InvoiceDraftEntity> {
    return this.drafts.findOneOrFail({ where: { id } });
  }

  async save(draft: InvoiceDraftEntity): Promise<InvoiceDraftEntity> {
    return this.drafts.save(draft);
  }
}
