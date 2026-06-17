export class EnrichInvoiceItemCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly candidateId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
