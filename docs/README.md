# Billing Hub Architecture Plan

This NestJS monorepo is a billing hub for invoice operations. The first implementation slice focuses only on creating invoices from candidates. The web app is out of scope; it is treated as an external caller of the API.

The create-invoice flow uses Kafka as the only asynchronous transport and event bus for this project. TypeORM with SQLite is the local durable store. CQRS is used inside each Nest app. A saga is appropriate because invoice creation is long-running, crosses multiple services, and needs durable batch/item state with partial failure handling.

## Create-Invoice Flow

```mermaid
sequenceDiagram
  autonumber
  participant Web as Web App
  participant API as API App
  participant Kafka as Kafka
  participant Orch as Invoice Orchestrator
  participant Enrich as Invoice Enricher
  participant ERP as ERP Invoice Worker
  participant DB as SQLite
  participant Ext as ERP System

  Web->>API: GET /invoice-candidates
  API->>DB: Query candidate read model
  API-->>Web: Candidates

  Web->>API: POST /invoice-batches
  API->>DB: Create batch + selected items
  API->>Kafka: invoice.batch.requested
  API-->>Web: batchId + requested status

  Kafka->>Orch: invoice.batch.requested
  Orch->>DB: Accept batch and request item enrichment
  Orch->>Kafka: invoice.item.enrichment_requested per item

  Kafka->>Enrich: invoice.item.enrichment_requested
  Enrich->>DB: Create invoice draft
  Enrich->>Kafka: invoice.item.enriched

  Kafka->>ERP: invoice.item.enriched
  ERP->>DB: Load draft and check idempotency
  ERP->>Ext: Create invoice
  Ext-->>ERP: External invoice reference
  ERP->>DB: Store external reference
  ERP->>Kafka: invoice.item.created

  Kafka->>Orch: invoice.item.created
  Orch->>DB: Update item and batch status
  Orch->>Kafka: invoice.batch.completed when all terminal
```

## Sub-Apps

| App | Runtime | Responsibility |
| --- | --- | --- |
| `api` | HTTP Nest app | Candidate queries and invoice batch submission. |
| `invoice-orchestrator` | Kafka consumer worker | Owns batch saga state and coordinates item progress. |
| `invoice-enricher` | Kafka consumer worker | Builds vendor-neutral invoice drafts from selected candidates. |
| `erp-invoice-worker` | Kafka consumer worker | Calls the configured ERP system to create external invoices. |

## Shared Libraries

| Library | Responsibility |
| --- | --- |
| `libs/config` | Typed `@nestjs/config` setup. |
| `libs/database` | TypeORM entities, migrations, repositories, SQLite config. |
| `libs/contracts` | HTTP DTOs, Kafka event contracts, value objects. |
| `libs/messaging` | Kafka publisher/consumer helpers, envelopes, idempotency helpers. |
| `libs/invoices` | Invoice domain commands, events, statuses, saga helpers. |
| `libs/erp` | Generic ERP client interface, fake ERP adapter, real adapter boundary. |
| `libs/observability` | Correlation IDs, structured logging, metrics hooks. |

## Why CQRS Fits

CQRS is a good fit here, but keep it pragmatic:

- Queries like `FindInvoiceCandidatesQuery` and `GetInvoiceBatchQuery` are read-focused and should not publish events.
- Commands like `CreateInvoiceBatchCommand`, `AcceptInvoiceBatchCommand`, and `CreateErpInvoiceCommand` represent business intent.
- Events like `InvoiceItemEnrichedEvent` and `InvoiceItemCreatedEvent` represent durable facts.
- Each Nest app can use `@nestjs/cqrs` internally without pretending Kafka is the same thing as the in-process Nest event bus.

Avoid over-splitting tiny handlers before the flow exists. Start with clear command/query/event classes, then extract more as complexity appears.

## Why Saga Fits

This is a saga because one user action starts multiple asynchronous steps:

- Create a batch.
- Enrich each selected candidate.
- Create one invoice per item in an external ERP.
- Aggregate item outcomes back into a batch status.
- Handle partial success, retries, and duplicate messages.

The saga should be persisted in SQLite through `invoice_batches` and `invoice_batch_items`. Kafka is the event stream, not the source of truth for current UI status.

```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> accepted: invoice.batch.requested consumed
  accepted --> processing: item enrichment requested
  processing --> completed: all items created
  processing --> completed_with_failures: some created, some failed
  processing --> failed: all failed or batch-level failure
  completed --> [*]
  completed_with_failures --> [*]
  failed --> [*]
```

## Recommended Packages

Core:

```bash
pnpm add @nestjs/cqrs @nestjs/config @nestjs/typeorm typeorm better-sqlite3
pnpm add @nestjs/microservices kafkajs class-validator class-transformer
```

Optional later:

```bash
pnpm add bullmq ioredis
```

Use Redis/BullMQ only if delayed retries, local job scheduling, or distributed coordination becomes necessary. The first pass can be Kafka plus database state.

## Implementation Order

1. Create shared libraries: `config`, `contracts`, `database`, `messaging`, `invoices`, `erp`.
2. Add TypeORM entities and migrations for batches, items, drafts, external refs, idempotency, and outbox.
3. Implement `api` candidate query and batch creation endpoint.
4. Publish `billing.invoice.batch.requested` to Kafka from the API.
5. Implement `invoice-orchestrator` consumer and saga state transitions.
6. Implement `invoice-enricher` with deterministic local/mock enrichment.
7. Implement `erp-invoice-worker` with fake ERP client first.
8. Add integration tests around the full Kafka-backed create-invoice path.

## Docs In This Folder

- [api.md](./api.md)
- [invoice-orchestrator.md](./invoice-orchestrator.md)
- [invoice-enricher.md](./invoice-enricher.md)
- [erp-invoice-worker.md](./erp-invoice-worker.md)
- [shared-libraries.md](./shared-libraries.md)
- [messaging-and-events.md](./messaging-and-events.md)
