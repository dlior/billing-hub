import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('invoice_drafts')
export class InvoiceDraftEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  batchId!: string;

  @Column({ unique: true })
  itemId!: string;

  @Column()
  customerRef!: string;

  @Column()
  currency!: string;

  @Column()
  invoiceDate!: string;

  @Column()
  dueDate!: string;

  @Column('simple-json')
  lines!: {
    description: string;
    quantity: number;
    unitAmountMinor: number;
    taxCode?: string;
  }[];

  @Column()
  candidateId!: string;

  @Column()
  customerId!: string;

  @Column()
  installmentId!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
