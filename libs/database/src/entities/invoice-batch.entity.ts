import { Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { InvoiceBatchStatus } from '../enums.js';
import { InvoiceBatchItemEntity } from './invoice-batch-item.entity.js';

@Entity('invoice_batches')
export class InvoiceBatchEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ unique: true })
  idempotencyKey!: string;

  @Column()
  requestedBy!: string;

  @Column({ type: 'varchar', default: InvoiceBatchStatus.Requested })
  status!: InvoiceBatchStatus;

  @Column({ nullable: true })
  correlationId!: string;

  @OneToMany(() => InvoiceBatchItemEntity, (item) => item.batch, { cascade: true })
  items!: InvoiceBatchItemEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
