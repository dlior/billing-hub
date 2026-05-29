# ERP Invoice Worker App

Nest project name: `erp-invoice-worker`

Runtime: Kafka consumer worker

The ERP invoice worker creates invoices in the configured external ERP system from vendor-neutral invoice drafts.

## Boundaries

The ERP worker owns:

- Mapping invoice drafts to ERP create-invoice requests.
- Calling the ERP system.
- Storing external invoice references.
- Emitting invoice item created or failed events.

The ERP worker does not own:

- Candidate selection.
- Enrichment.
- Batch completion decisions.
- HTTP endpoints.

## Flow

```mermaid
sequenceDiagram
  autonumber
  participant Kafka
  participant Worker as ERP Invoice Worker
  participant DB as SQLite
  participant ERP as External ERP

  Kafka->>Worker: invoice.item.enriched
  Worker->>DB: Load draft by draftId
  Worker->>DB: Check external_invoice_refs by itemId
  alt Already created
    Worker->>Kafka: invoice.item.created
  else Not created
    Worker->>ERP: Create invoice with stable external id
    ERP-->>Worker: External invoice id/number
    Worker->>DB: Save external invoice ref
    Worker->>Kafka: invoice.item.created
  end
```

## Suggested Structure

```text
apps/erp-invoice-worker/src/
  main.ts
  erp-invoice-worker.module.ts
  consumers/
    invoice-item-enriched.consumer.ts
  commands/
    create-erp-invoice.command.ts
    create-erp-invoice.handler.ts
  services/
    erp-invoice-mapper.service.ts
    erp-invoice-client.service.ts
```

## Consumed Topic

```text
billing.invoice.item.enriched
```

Consumer group:

```text
billing-hub.erp-invoice-worker
```

## Produced Topics

```text
billing.invoice.item.created
billing.invoice.item.failed
```

## ERP Client Boundary

Keep the integration generic:

```ts
export interface ErpInvoiceClient {
  createInvoice(input: ErpCreateInvoiceInput): Promise<ErpCreateInvoiceResult>;
}

export interface ErpCreateInvoiceInput {
  externalId: string;
  customerRef: string;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  lines: Array<{
    description: string;
    quantity: number;
    unitAmountMinor: number;
    taxCode?: string;
  }>;
}

export interface ErpCreateInvoiceResult {
  externalInvoiceId: string;
  externalInvoiceNumber?: string;
}
```

Start with `FakeErpInvoiceClient`, then add a real adapter behind the same interface.

## Command Example

```ts
export class CreateErpInvoiceCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly draftId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
```

Handler outline:

```ts
@CommandHandler(CreateErpInvoiceCommand)
export class CreateErpInvoiceHandler
  implements ICommandHandler<CreateErpInvoiceCommand>
{
  async execute(command: CreateErpInvoiceCommand): Promise<void> {
    if (await this.idempotency.exists('erp-invoice-worker', command.eventId)) return;

    const existingRef = await this.externalRefs.findByItemId(command.itemId);
    if (existingRef) {
      await this.publishCreated(command, existingRef);
      return;
    }

    const draft = await this.drafts.getById(command.draftId);
    const input = this.mapper.toCreateInvoiceInput(draft, {
      externalId: `billing-hub:${command.itemId}`,
    });

    try {
      const result = await this.erp.createInvoice(input);
      const ref = await this.externalRefs.saveCreated(command.itemId, result);
      await this.publishCreated(command, ref);
      await this.idempotency.record('erp-invoice-worker', command.eventId);
    } catch (error) {
      const mapped = this.errorMapper.map(error);
      if (mapped.retryable) throw error;
      await this.publishFailed(command, mapped.reasonCode, mapped.message, false);
    }
  }
}
```

## Idempotency

External side effects need strong idempotency:

- Use `itemId` as the internal idempotency anchor.
- Send stable external id `billing-hub:{itemId}` to the ERP system if supported.
- Check `external_invoice_refs` before every external call.
- On uncertain failures, search the ERP by external id before retrying creation.

## Configuration

```text
APP_NAME=erp-invoice-worker
DATABASE_URL=sqlite:./data/billing-hub.sqlite
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=billing-hub-erp-invoice-worker
KAFKA_GROUP_ID=billing-hub.erp-invoice-worker
ERP_USE_FAKE_CLIENT=true
ERP_BASE_URL=http://localhost:8080
ERP_API_KEY=local-dev
```

## Tests

- Valid draft maps to expected ERP payload.
- Successful ERP call stores external reference.
- Duplicate event does not call ERP again.
- Retryable ERP error is retried.
- Non-retryable ERP validation error emits item failed.
