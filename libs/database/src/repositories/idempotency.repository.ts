import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity.js';

@Injectable()
export class IdempotencyRepository {
  constructor(
    @InjectRepository(IdempotencyRecordEntity)
    private readonly records: Repository<IdempotencyRecordEntity>,
  ) {}

  async exists(consumerName: string, eventId: string): Promise<boolean> {
    const count = await this.records.count({ where: { consumerName, eventId } });
    return count > 0;
  }

  async record(consumerName: string, eventId: string, eventType?: string, result?: string): Promise<void> {
    const rec = this.records.create({ id: randomUUID(), consumerName, eventId, eventType, result });
    await this.records.save(rec);
  }
}
