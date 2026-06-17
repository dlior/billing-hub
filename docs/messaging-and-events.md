# Kafka Messaging And Events

Kafka is the only asynchronous transport and event bus for this project. Use it for both command-like workflow triggers and domain events, while keeping the database as the source of truth for current state.

## Topic Map

```mermaid
flowchart LR
  API[api] --> T1[billing.invoice.batch.requested]
  T1 --> Orch[invoice-orchestrator]
  Orch --> T2[billing.invoice.item.enrichment_requested]
  T2 --> Enrich[invoice-enricher]
  Enrich --> T3[billing.invoice.item.enriched]
  Enrich --> TF[billing.invoice.item.failed]
  T3 --> ERP[erp-invoice-worker]
  ERP --> TC[billing.invoice.item.created]
  ERP --> TF
  TC --> Orch
  TF --> Orch
  Orch --> TB[billing.invoice.batch.completed]
  Orch --> TBF[billing.invoice.batch.completed_with_failures]
  Orch --> TBA[billing.invoice.batch.failed]
```

## Topics

```text
billing.invoice.batch.requested
billing.invoice.batch.accepted
billing.invoice.item.enrichment_requested
billing.invoice.item.enriched
billing.invoice.item.created
billing.invoice.item.failed
billing.invoice.batch.completed
billing.invoice.batch.completed_with_failures
billing.invoice.batch.failed
```

Topic keys:

- Batch events: `batchId`.
- Item events: `itemId`.

Use item keys for item events to preserve per-item ordering and allow parallel processing across items.

## Event Envelope

```json
{
  "eventId": "uuid",
  "eventType": "InvoiceItemEnriched",
  "schemaVersion": 1,
  "correlationId": "uuid",
  "causationId": "uuid",
  "occurredAt": "2026-05-28T00:00:00.000Z",
  "payload": {}
}
```

## Event Contracts

Batch requested:

```json
{
  "eventType": "InvoiceBatchRequested",
  "payload": {
    "batchId": "batch-uuid"
  }
}
```

Item enrichment requested:

```json
{
  "eventType": "InvoiceItemEnrichmentRequested",
  "payload": {
    "batchId": "batch-uuid",
    "itemId": "item-uuid",
    "candidateId": "cand-001"
  }
}
```

Item enriched:

```json
{
  "eventType": "InvoiceItemEnriched",
  "payload": {
    "batchId": "batch-uuid",
    "itemId": "item-uuid",
    "draftId": "draft-uuid"
  }
}
```

Item created:

```json
{
  "eventType": "InvoiceItemCreated",
  "payload": {
    "batchId": "batch-uuid",
    "itemId": "item-uuid",
    "draftId": "draft-uuid",
    "externalSystem": "erp",
    "externalInvoiceId": "erp-invoice-123",
    "externalInvoiceNumber": "INV-10001"
  }
}
```

Item failed:

```json
{
  "eventType": "InvoiceItemFailed",
  "payload": {
    "batchId": "batch-uuid",
    "itemId": "item-uuid",
    "stage": "enrichment",
    "reasonCode": "CUSTOMER_MAPPING_MISSING",
    "message": "Customer mapping is missing",
    "retryable": false
  }
}
```

## Outbox Pattern

Directly publishing to Kafka after a database write is fine for the first thin spike. The intended reliable design should use an outbox table.

```mermaid
sequenceDiagram
  participant Handler
  participant DB as SQLite Transaction
  participant Outbox as Outbox Publisher
  participant Kafka

  Handler->>DB: Update domain state
  Handler->>DB: Insert outbox_events row
  DB-->>Handler: Commit
  Outbox->>DB: Read unpublished events
  Outbox->>Kafka: Publish event
  Kafka-->>Outbox: Ack
  Outbox->>DB: Mark event published
```

Outbox table fields:

```text
id
topic
message_key
event_type
payload_json
correlation_id
causation_id
created_at
published_at
publish_attempts
last_error
```

## Consumer Idempotency

Every consumer should record processed `eventId`s:

```text
consumer_name
event_id
event_type
processed_at
result
```

Handler rule:

```ts
if (await idempotency.exists(consumerName, event.eventId)) {
  return;
}

await handleEvent(event);
await idempotency.record(consumerName, event.eventId);
```

For external ERP calls, event idempotency is not enough. Also use item-level external idempotency with `itemId`.

## Retry Policy

Retry by throwing from the consumer for infrastructure failures:

- Database unavailable.
- Kafka unavailable.
- Temporary ERP outage.
- ERP rate limit.

Publish `billing.invoice.item.failed` for business failures:

- Candidate cannot be billed.
- Missing mapping.
- Invalid amount.
- Unsupported currency.
- Permanent ERP validation rejection.

## Redis And BullMQ

Do not add Redis/BullMQ in the first create-invoice implementation unless a specific need appears.

Good reasons to add them later:

- Delayed retries that should not block Kafka partitions.
- Scheduled reconciliation jobs.
- Local admin jobs.
- Distributed locks if SQLite becomes insufficient.

Even if Redis is added, saga state stays in SQLite. Redis should be operational support, not the source of truth.
