export class AcceptInvoiceBatchCommand {
  constructor(
    public readonly batchId: string,
    public readonly eventId: string,
    public readonly correlationId: string,
  ) {}
}
