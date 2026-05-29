export class MarkInvoiceItemCreatedCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
