# Invoice Enricher App

Nest project name: `invoice-enricher`

Runtime: Kafka consumer worker

The enricher converts selected invoice candidates into complete, vendor-neutral invoice drafts.

## Boundaries

The enricher owns:

- Loading source candidate context.
- Validating whether an item can become an invoice draft.
- Building invoice draft rows.
- Emitting enriched or failed item events.

The enricher does not own:

- Batch orchestration.
- ERP API calls.
- ERP-specific request payloads.

## Flow

```mermaid
flowchart LR
  A[Kafka: invoice.item.enrichment_requested] --> B[EnrichInvoiceItemCommand]
  B --> C[Load candidate context]
  C --> D{Valid?}
  D -- Yes --> E[(invoice_drafts)]
  E --> F[Kafka: invoice.item.enriched]
  D -- No --> G[Kafka: invoice.item.failed]
```

## Suggested Structure

```text
apps/invoice-enricher/src/
  main.ts
  invoice-enricher.module.ts
  consumers/
    invoice-item-enrichment-requested.consumer.ts
  commands/
    enrich-invoice-item.command.ts
    enrich-invoice-item.handler.ts
  services/
    candidate-context-loader.service.ts
    invoice-draft-builder.service.ts
    invoice-draft-validator.service.ts
```

## Consumed Topic

```text
billing.invoice.item.enrichment_requested
```

Consumer group:

```text
billing-hub.invoice-enricher
```

## Produced Topics

```text
billing.invoice.item.enriched
billing.invoice.item.failed
```

## Draft Shape

Use a vendor-neutral draft so the ERP worker is the only place that knows vendor details.

```ts
export interface InvoiceDraft {
  draftId: string;
  batchId: string;
  itemId: string;
  customerRef: string;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  lines: InvoiceDraftLine[];
  source: {
    candidateId: string;
    customerId: string;
    installmentId: string;
  };
}

export interface InvoiceDraftLine {
  description: string;
  quantity: number;
  unitAmountMinor: number;
  taxCode?: string;
}
```

## Command Example

```ts
export class EnrichInvoiceItemCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly candidateId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
```

Handler outline:

```ts
@CommandHandler(EnrichInvoiceItemCommand)
export class EnrichInvoiceItemHandler
  implements ICommandHandler<EnrichInvoiceItemCommand>
{
  async execute(command: EnrichInvoiceItemCommand): Promise<void> {
    if (await this.idempotency.exists('invoice-enricher', command.eventId)) return;

    const existingDraft = await this.drafts.findByItemId(command.itemId);
    if (existingDraft) {
      await this.publishEnriched(command, existingDraft.id);
      return;
    }

    const context = await this.loader.load(command.candidateId);
    const validation = this.validator.validate(context);

    if (!validation.ok) {
      await this.publishFailed(command, validation.reasonCode, validation.message, false);
      return;
    }

    const draft = this.builder.build(command, context);
    await this.drafts.save(draft);
    await this.publishEnriched(command, draft.draftId);
    await this.idempotency.record('invoice-enricher', command.eventId);
  }
}
```

## Failure Policy

Publish `billing.invoice.item.failed` for business failures:

- Candidate is not billable.
- Customer mapping is missing.
- Amount is zero or negative.
- Currency is unsupported.

Throw for infrastructure failures so Kafka processing can retry:

- Database unavailable.
- Temporary source lookup failure.
- Kafka publish failure.

## Configuration

```text
APP_NAME=invoice-enricher
DATABASE_URL=sqlite:./data/billing-hub.sqlite
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=billing-hub-invoice-enricher
KAFKA_GROUP_ID=billing-hub.invoice-enricher
```

## Tests

- Valid input creates one draft.
- Duplicate event does not create duplicate drafts.
- Invalid candidate emits item failed.
- Draft builder maps dates, amount, currency, customer, and source refs.
- Infrastructure errors are retryable.
