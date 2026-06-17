import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('external_invoice_refs')
export class ExternalInvoiceRefEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ unique: true })
  itemId!: string;

  @Column()
  draftId!: string;

  @Column()
  externalSystem!: string;

  @Column()
  externalInvoiceId!: string;

  @Column({ nullable: true })
  externalInvoiceNumber!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
