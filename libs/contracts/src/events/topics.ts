export const KafkaTopics = {
  BATCH_REQUESTED: 'billing.invoice.batch.requested',
  BATCH_ACCEPTED: 'billing.invoice.batch.accepted',
  BATCH_COMPLETED: 'billing.invoice.batch.completed',
  BATCH_COMPLETED_WITH_FAILURES: 'billing.invoice.batch.completed_with_failures',
  BATCH_FAILED: 'billing.invoice.batch.failed',
  ITEM_ENRICHMENT_REQUESTED: 'billing.invoice.item.enrichment_requested',
  ITEM_ENRICHED: 'billing.invoice.item.enriched',
  ITEM_CREATED: 'billing.invoice.item.created',
  ITEM_FAILED: 'billing.invoice.item.failed',
} as const;
