import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('outbox_events')
export class OutboxEventEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  topic!: string;

  @Column()
  messageKey!: string;

  @Column()
  eventType!: string;

  @Column('text')
  payloadJson!: string;

  @Column({ nullable: true })
  correlationId!: string;

  @Column({ nullable: true })
  causationId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ nullable: true, type: 'datetime' })
  publishedAt!: Date;

  @Column({ default: 0 })
  publishAttempts!: number;

  @Column({ nullable: true, type: 'text' })
  lastError!: string;
}
