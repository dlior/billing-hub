import { Column, CreateDateColumn, Entity, PrimaryColumn, Unique } from 'typeorm';

@Entity('idempotency_records')
@Unique(['consumerName', 'eventId'])
export class IdempotencyRecordEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column()
  consumerName!: string;

  @Column()
  eventId!: string;

  @Column({ nullable: true })
  eventType!: string;

  @Column({ nullable: true })
  result!: string;

  @CreateDateColumn()
  processedAt!: Date;
}
