export enum InvoiceBatchStatus {
  Requested = 'requested',
  Accepted = 'accepted',
  Processing = 'processing',
  Completed = 'completed',
  CompletedWithFailures = 'completed_with_failures',
  Failed = 'failed',
}

export enum InvoiceBatchItemStatus {
  Requested = 'requested',
  EnrichmentRequested = 'enrichment_requested',
  Enriched = 'enriched',
  CreateRequested = 'create_requested',
  Created = 'created',
  Failed = 'failed',
}
