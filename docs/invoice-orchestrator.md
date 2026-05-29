# Invoice Orchestrator App

Nest project name: `invoice-orchestrator`

Runtime: Kafka consumer worker

The orchestrator owns the create-invoice saga. It reacts to batch and item events, updates durable state, and emits the next events in the workflow.

## Boundaries

The orchestrator owns:

- Batch saga state.
- Per-item state transitions.
- Deciding when a batch is complete.
- Emitting enrichment requests.
- Reacting to item terminal events.

The orchestrator does not own:

- Candidate enrichment logic.
- ERP payload mapping.
- External ERP calls.
- HTTP endpoints.

## Saga Flow

```mermaid
flowchart TD
  A[Kafka: invoice.batch.requested] --> B[AcceptInvoiceBatchCommand]
  B --> C[(invoice_batches: accepted)]
  C --> D[Request enrichment for each item]
  D --> E[Kafka: invoice.item.enrichment_requested]
  F[Kafka: invoice.item.created] --> G[MarkInvoiceItemCreatedCommand]
  H[Kafka: invoice.item.failed] --> I[MarkInvoiceItemFailedCommand]
  G --> J{All items terminal?}
  I --> J
  J -- No --> K[Keep batch processing]
  J -- Yes, all created --> L[Kafka: invoice.batch.completed]
  J -- Yes, mixed result --> M[Kafka: invoice.batch.completed_with_failures]
  J -- Yes, all failed --> N[Kafka: invoice.batch.failed]
```

## Suggested Structure

```text
apps/invoice-orchestrator/src/
  main.ts
  invoice-orchestrator.module.ts
  consumers/
    invoice-batch-requested.consumer.ts
    invoice-item-created.consumer.ts
    invoice-item-failed.consumer.ts
  commands/
    accept-invoice-batch.command.ts
    accept-invoice-batch.handler.ts
    request-invoice-item-enrichment.command.ts
    request-invoice-item-enrichment.handler.ts
    mark-invoice-item-created.command.ts
    mark-invoice-item-created.handler.ts
    mark-invoice-item-failed.command.ts
    mark-invoice-item-failed.handler.ts
  sagas/
    create-invoice-batch.saga.ts
```

## Consumed Topics

```text
billing.invoice.batch.requested
billing.invoice.item.created
billing.invoice.item.failed
```

Consumer group:

```text
billing-hub.invoice-orchestrator
```

## Produced Topics

```text
billing.invoice.batch.accepted
billing.invoice.item.enrichment_requested
billing.invoice.batch.completed
billing.invoice.batch.completed_with_failures
billing.invoice.batch.failed
```

## Command Example

```ts
export class AcceptInvoiceBatchCommand {
  constructor(
    public readonly batchId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
```

Handler outline:

```ts
@CommandHandler(AcceptInvoiceBatchCommand)
export class AcceptInvoiceBatchHandler
  implements ICommandHandler<AcceptInvoiceBatchCommand>
{
  async execute(command: AcceptInvoiceBatchCommand): Promise<void> {
    const alreadyProcessed = await this.idempotency.exists(
      'invoice-orchestrator',
      command.eventId,
    );
    if (alreadyProcessed) return;

    const batch = await this.batches.accept(command.batchId);
    const items = await this.items.markEnrichmentRequested(batch.id);

    for (const item of items) {
      await this.kafka.publish('billing.invoice.item.enrichment_requested', item.id, {
        eventId: randomUUID(),
        eventType: 'InvoiceItemEnrichmentRequested',
        schemaVersion: 1,
        correlationId: command.correlationId,
        causationId: command.eventId,
        occurredAt: new Date().toISOString(),
        payload: {
          batchId: batch.id,
          itemId: item.id,
          candidateId: item.candidateId,
        },
      });
    }

    await this.idempotency.record('invoice-orchestrator', command.eventId);
  }
}
```

## State Model

Batch statuses:

```text
requested -> accepted -> processing -> completed
                                  \-> completed_with_failures
                                  \-> failed
```

Item statuses:

```text
requested -> enrichment_requested -> enriched -> create_requested -> created
                                      \-> failed
```

## Saga Guidance

In Nest CQRS, sagas are usually RxJS streams that react to in-process events and emit commands. In this project, Kafka events enter the app through consumers, then the consumer can execute commands and publish in-process domain events. Use a saga where it clarifies orchestration, especially for:

- Turning `InvoiceBatchAcceptedEvent` into many `RequestInvoiceItemEnrichmentCommand`s.
- Turning item terminal events into `CompleteInvoiceBatchCommand` when all items are done.

Do not keep saga truth in memory. Persist progress in TypeORM entities.

## Configuration

```text
APP_NAME=invoice-orchestrator
DATABASE_URL=sqlite:./data/billing-hub.sqlite
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=billing-hub-invoice-orchestrator
KAFKA_GROUP_ID=billing-hub.invoice-orchestrator
```

## Tests

- Batch requested event accepts the batch.
- Duplicate batch requested event does not emit duplicate enrichment events.
- One enrichment request is emitted per item.
- Item created/failed events update item state.
- Batch reaches `completed`, `completed_with_failures`, or `failed` correctly.
