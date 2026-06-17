export class MarkInvoiceItemFailedCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly reasonCode: string,
    public readonly message: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
