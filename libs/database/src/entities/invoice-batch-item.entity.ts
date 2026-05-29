import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { InvoiceBatchItemStatus } from '../enums.js';
import { InvoiceBatchEntity } from './invoice-batch.entity.js';

@Entity('invoice_batch_items')
export class InvoiceBatchItemEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  batchId!: string;

  @ManyToOne(() => InvoiceBatchEntity, (batch) => batch.items)
  batch!: InvoiceBatchEntity;

  @Column()
  candidateId!: string;

  @Column()
  customerId!: string;

  @Column()
  installmentId!: string;

  @Column('int')
  amountMinor!: number;

  @Column()
  currency!: string;

  @Column()
  dueDate!: string;

  @Column({ type: 'varchar', default: InvoiceBatchItemStatus.Requested })
  status!: InvoiceBatchItemStatus;

  @Column({ nullable: true })
  failureReasonCode!: string;

  @Column({ nullable: true })
  failureMessage!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
