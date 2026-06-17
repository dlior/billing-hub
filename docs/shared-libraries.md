# Shared Libraries

Create shared libraries under `libs/` when implementation starts. Keep them narrow and reusable across apps.

## Library Map

```mermaid
flowchart TD
  API[apps/api] --> Config[libs/config]
  API --> DB[libs/database]
  API --> Contracts[libs/contracts]
  API --> Messaging[libs/messaging]

  Orch[apps/invoice-orchestrator] --> Config
  Orch --> DB
  Orch --> Contracts
  Orch --> Messaging
  Orch --> Domain[libs/invoices]

  Enrich[apps/invoice-enricher] --> Config
  Enrich --> DB
  Enrich --> Contracts
  Enrich --> Messaging
  Enrich --> Domain

  ERPWorker[apps/erp-invoice-worker] --> Config
  ERPWorker --> DB
  ERPWorker --> Contracts
  ERPWorker --> Messaging
  ERPWorker --> Domain
  ERPWorker --> ERP[libs/erp]
```

## `libs/config`

Typed configuration using `@nestjs/config`.

Example:

```ts
export interface KafkaAppConfig {
  brokers: string[];
  clientId: string;
  groupId?: string;
}

export const kafkaConfig = () => ({
  brokers: process.env.KAFKA_BROKERS?.split(',') ?? ['localhost:9092'],
  clientId: process.env.KAFKA_CLIENT_ID ?? 'billing-hub',
  groupId: process.env.KAFKA_GROUP_ID,
});
```

## `libs/contracts`

Shared boundary contracts:

```text
libs/contracts/src/
  http/
  events/
  value-objects/
```

Event envelope:

```ts
export interface EventEnvelope<TPayload> {
  eventId: string;
  eventType: string;
  schemaVersion: number;
  correlationId: string;
  causationId?: string;
  occurredAt: string;
  payload: TPayload;
}
```

Rules:

- Use minor units for money.
- Use ISO strings at service boundaries.
- Add `schemaVersion` from the first event.
- Keep ERP-specific field names out of API contracts.

## `libs/database`

TypeORM configuration, entities, migrations, and repository helpers.

Initial entities:

```text
InvoiceBatchEntity
InvoiceBatchItemEntity
InvoiceDraftEntity
ExternalInvoiceRefEntity
IdempotencyRecordEntity
OutboxEventEntity
```

Recommended status enums:

```ts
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
```

Use migrations instead of TypeORM `synchronize` once tables exist.

## `libs/messaging`

Kafka helpers and message handling utilities.

Recommended exports:

- `KafkaEventPublisher`
- `KafkaConsumerRegistrar`
- `EventEnvelope`
- `IdempotentEventHandler`
- `OutboxPublisher`

Publisher shape:

```ts
export interface KafkaEventPublisher {
  publish<TPayload>(
    topic: string,
    key: string,
    event: EventEnvelope<TPayload>,
  ): Promise<void>;
}
```

## `libs/invoices`

Shared invoice domain concepts:

```text
libs/invoices/src/
  commands/
  events/
  models/
  statuses/
  policies/
```

Good candidates:

- Command/event classes reused across apps.
- Status enums.
- Invoice draft model.
- Business policies that are not app-specific.

Avoid sharing HTTP controllers, Kafka consumers, or ERP mapping here.

## `libs/erp`

Generic ERP integration boundary:

- `ErpInvoiceClient`
- `FakeErpInvoiceClient`
- Real ERP adapter implementation later.
- ERP error mapper.
- Auth provider for the selected ERP.

The rest of the system should depend on the generic interface, not a vendor-specific SDK.

## `libs/observability`

Shared logging and tracing helpers.

Every log line should carry:

- `appName`
- `correlationId`
- `batchId` when known
- `itemId` when known
- `eventId` when known
