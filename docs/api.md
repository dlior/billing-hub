# API App

Nest project name: `api`

Runtime: HTTP Nest application

The API is the boundary used by the future web app. It exposes candidate discovery and accepts selected candidates for invoice creation. It persists the requested batch and publishes the first Kafka event.

## Boundaries

The API owns:

- HTTP validation and response shape.
- Candidate read queries.
- Batch request creation.
- Publishing `billing.invoice.batch.requested`.
- Read endpoints for batch status.

The API does not own:

- Enrichment.
- ERP-specific mapping.
- External ERP calls.
- Long-running orchestration after the batch is requested.

## Endpoints

```http
GET /invoice-candidates?accountId=acc_123&fromDate=2026-06-01&toDate=2026-06-30
```

```http
POST /invoice-batches
Content-Type: application/json

{
  "idempotencyKey": "web-request-123",
  "requestedBy": "user-123",
  "candidates": [
    {
      "candidateId": "cand-001",
      "customerId": "cust-001",
      "installmentId": "inst-001",
      "amountMinor": 12000,
      "currency": "USD",
      "dueDate": "2026-06-15"
    }
  ]
}
```

Response:

```json
{
  "batchId": "batch-uuid",
  "status": "requested"
}
```

```http
GET /invoice-batches/:batchId
```

## Suggested Structure

```text
apps/api/src/
  main.ts
  api.module.ts
  invoices/
    invoices.module.ts
    controllers/
      invoice-candidates.controller.ts
      invoice-batches.controller.ts
    dto/
      find-invoice-candidates.dto.ts
      create-invoice-batch.dto.ts
    queries/
      find-invoice-candidates.query.ts
      find-invoice-candidates.handler.ts
      get-invoice-batch.query.ts
      get-invoice-batch.handler.ts
    commands/
      create-invoice-batch.command.ts
      create-invoice-batch.handler.ts
```

## CQRS

Queries:

```ts
export class FindInvoiceCandidatesQuery {
  constructor(
    public readonly accountId: string,
    public readonly fromDate: string,
    public readonly toDate: string,
  ) {}
}
```

Commands:

```ts
export class CreateInvoiceBatchCommand {
  constructor(
    public readonly idempotencyKey: string,
    public readonly requestedBy: string,
    public readonly candidates: SelectedInvoiceCandidate[],
    public readonly correlationId: string,
  ) {}
}
```

Command handler outline:

```ts
@CommandHandler(CreateInvoiceBatchCommand)
export class CreateInvoiceBatchHandler
  implements ICommandHandler<CreateInvoiceBatchCommand>
{
  async execute(command: CreateInvoiceBatchCommand): Promise<CreateInvoiceBatchResult> {
    const existing = await this.batches.findByIdempotencyKey(command.idempotencyKey);
    if (existing) return { batchId: existing.id, status: existing.status };

    const batch = await this.batches.createRequestedBatch(command);

    await this.kafka.publish('billing.invoice.batch.requested', batch.id, {
      eventId: randomUUID(),
      eventType: 'InvoiceBatchRequested',
      schemaVersion: 1,
      correlationId: command.correlationId,
      causationId: command.idempotencyKey,
      occurredAt: new Date().toISOString(),
      payload: { batchId: batch.id },
    });

    return { batchId: batch.id, status: batch.status };
  }
}
```

For production reliability, replace direct publish after DB write with the outbox pattern described in [messaging-and-events.md](./messaging-and-events.md).

## Kafka Event

Topic:

```text
billing.invoice.batch.requested
```

Key:

```text
batchId
```

Payload should contain `batchId`, not the full candidate list. Consumers should load durable state from the database.

## Configuration

```text
APP_NAME=api
HTTP_PORT=3000
DATABASE_URL=sqlite:./data/billing-hub.sqlite
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=billing-hub-api
```

## Tests

- Candidate query validates filters.
- Batch creation rejects invalid candidate selections.
- Batch creation is idempotent by `idempotencyKey`.
- Batch creation persists batch and items.
- Batch creation publishes one Kafka event.
- Batch status endpoint returns current item states.
