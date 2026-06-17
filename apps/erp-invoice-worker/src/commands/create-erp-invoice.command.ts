export class CreateErpInvoiceCommand {
  constructor(
    public readonly batchId: string,
    public readonly itemId: string,
    public readonly draftId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
